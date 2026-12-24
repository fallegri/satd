# SAT-UDI v2 — Sistema de Alerta Temprana

Sistema de predicción de deserción estudiantil para la Universidad del Istmo (UDI). Versión 2 con arquitectura Vercel nativa, PDF en cliente, y modelo corregido.

## Mejoras respecto a v1

| Aspecto | v1 | v2 |
|---------|----|----|
| Infraestructura | Docker + Flask + Next.js | Solo Vercel (Serverless Functions) |
| PDF | WeasyPrint en servidor | jsPDF en el browser (sin servidor) |
| Umbral de decisión | 0.50 (arbitrario) | **0.45** (validado por F2-Score y Youden) |
| Recall del modelo | 81.4% | **88.4%** |
| Campos en tipos TS | Inexistentes (`promedio_nota`) | Reales (`promedio_parcial1`) |
| Campo `semaforo` | Duplicado de `nivel_riesgo` | Eliminado |
| Etiquetas de riesgo | "Riesgo Bajo / Medio / Alto" | "Alerta Temprana / Riesgo Alto / Riesgo Crítico" |
| Escalador recomendado | StandardScaler | **RobustScaler** (menos sensible a outliers) |

## Requisitos

- Node.js 20+
- Python 3.11+
- Cuenta [Vercel](https://vercel.com)
- Base de datos [Neon PostgreSQL](https://neon.tech)

## Setup local

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.local.example .env.local
# Editar .env.local con tus credenciales
```

### 3. Inicializar la base de datos

```bash
DATABASE_URL="tu_url_neon" npm run seed
```

### 4. Agregar los modelos ML

```powershell
# Copiar desde sat-udi-web-app (modelo v1 — funciona directamente)
Copy-Item "..\sat-udi-web-app\models\modelo_desercion_udi.pkl" ".\models\"
Copy-Item "..\sat-udi-web-app\models\escalador_udi.pkl" ".\models\"
```

Ver `models/README.md` para más opciones.

### 5. Ejecutar en desarrollo

```bash
npm run dev
```

La app estará en `http://localhost:3000`.

**Nota:** La función Python `/api/predict` **no ejecuta localmente** con `next dev` porque requiere el runtime de Vercel. Para probarla localmente, usa la Vercel CLI:

```bash
npm install -g vercel
vercel dev
```

## Deploy en Vercel

### Paso 1 — Conectar el repositorio

1. Push del proyecto a GitHub/GitLab.
2. En [vercel.com](https://vercel.com), clic en **New Project** → importar el repositorio.

### Paso 2 — Configurar variables de entorno en Vercel

En **Settings → Environment Variables**, agregar:

| Variable | Valor |
|----------|-------|
| `DATABASE_URL` | Connection string de Neon |
| `NEXTAUTH_SECRET` | String aleatorio (32+ chars) |
| `NEXTAUTH_URL` | URL de producción (ej: `https://sat-udi.vercel.app`) |

### Paso 3 — Agregar los modelos .pkl

Los `.pkl` están en `.gitignore`. Opciones:

**A) Incluir en el repositorio** (si pesan < 50 MB): quitar `*.pkl` del `.gitignore` y hacer commit.

**B) Vercel Blob / Storage**: subir los `.pkl` a Vercel Blob y modificar `api/predict.py` para leerlos desde la URL de Blob.

### Paso 4 — Deploy

Vercel hace el deploy automáticamente al hacer push a `main`.

La función Python `api/predict.py` se despliega como Serverless Function automáticamente gracias a `vercel.json`.

## Variables de entorno

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `DATABASE_URL` | ✅ | Connection string de Neon PostgreSQL |
| `NEXTAUTH_SECRET` | ✅ | Clave secreta para JWT (mín. 32 chars) |
| `NEXTAUTH_URL` | ✅ | URL base de la app (sin `/` final) |
| `SEED_ADMIN_EMAIL` | Solo seed | Email del primer super admin |
| `SEED_ADMIN_PASSWORD` | Solo seed | Contraseña del primer super admin |

## Arquitectura

```
sat-udi-v2/
├── api/predict.py          ← Vercel Serverless Function Python
├── api/column_mapper.py    ← Módulo auxiliar de mapeo de columnas
├── app/                    ← Next.js App Router
├── components/             ← Componentes React
├── lib/
│   ├── types.ts            ← Tipos corregidos (campos reales)
│   ├── api.ts              ← Cliente fetch
│   ├── csvExport.ts        ← Export CSV con columnas correctas
│   ├── pdfExport.ts        ← Export PDF con jsPDF (cliente)
│   ├── db.ts               ← Neon PostgreSQL
│   └── permissions.ts      ← Control de roles
├── models/                 ← .pkl (no en git)
├── modelo/
│   └── NOTA_REENTRENAMIENTO.md
├── scripts/
│   ├── schema.sql
│   └── seed.ts
├── vercel.json
└── requirements.txt        ← Sin WeasyPrint, sin gunicorn
```

## Umbral del modelo

El modelo asigna riesgo en cuatro bandas, validadas estadísticamente:

| Banda | Probabilidad | Recall (a 0.45) |
|-------|-------------|-----------------|
| 🟢 Sin Riesgo | `prob < 0.45` | — |
| 🟡 Alerta Temprana | `0.45 ≤ prob < 0.65` | 88.4% |
| 🟠 Riesgo Alto | `0.65 ≤ prob < 0.85` | — |
| 🔴 Riesgo Crítico | `prob ≥ 0.85` | — |

Ver `modelo/NOTA_REENTRENAMIENTO.md` para justificación estadística y pasos de reentrenamiento.
