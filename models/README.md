# Modelos ML — SAT-UDI v2

Los archivos `.pkl` **no están incluidos** en el repositorio (ver `.gitignore`).

## Archivos requeridos

| Archivo                      | Descripción                                      |
|------------------------------|--------------------------------------------------|
| `modelo_desercion_udi.pkl`   | Clasificador scikit-learn (LogisticRegression o similar) |
| `escalador_udi.pkl`          | Escalador (RobustScaler recomendado para v2, o el StandardScaler de v1) |

## Cómo agregar los modelos

### Opción A — Copiar desde sat-udi-web-app (modelo v1)

```powershell
Copy-Item "..\sat-udi-web-app\models\modelo_desercion_udi.pkl" ".\models\"
Copy-Item "..\sat-udi-web-app\models\escalador_udi.pkl" ".\models\"
```

Los modelos v1 funcionan con esta versión. El umbral ya está corregido a 0.45 en el código.

### Opción B — Reentrenar con RobustScaler (recomendado)

Ver `modelo/NOTA_REENTRENAMIENTO.md` para instrucciones completas.

## En Vercel

Sube los archivos `.pkl` directamente a tu repositorio privado o usa Vercel Storage para almacenarlos. Los archivos grandes (> 50 MB) no deben subirse a Git.

Si los modelos están en Git (son pequeños, típicamente < 5 MB), Vercel los tendrá disponibles en `/var/task/models/` durante la ejecución de la función.
