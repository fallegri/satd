"""
SAT-UDI v2 — Vercel Serverless Function Python
POST /api/predict

Vercel detecta este archivo como una Serverless Function Python.
El runtime `vercel-python` ejecuta la app Flask directamente —
no requiere gunicorn ni BaseHTTPRequestHandler.

Correcciones respecto a v1:
- Bug 1: campos reales (promedio_parcial1/2, materias_sin_parcial1/2)
- Bug 2: umbral de decisión 0.45 (en lugar de 0.50)
- Bug 3: eliminado campo `semaforo` duplicado (solo `nivel_riesgo`)
- Mejora M2: cuatro bandas bien definidas con documentación estadística
"""
import os
import re
import io
import sys
import traceback

import joblib
import pandas as pd
from flask import Flask, request, jsonify, make_response
from flask_cors import CORS

# Garantizar que el directorio de la función esté en el path
_HERE = os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

from column_mapper import detect_column_mapping, apply_column_mapping, get_missing_columns  # noqa: E402

# ── Rutas a los modelos ────────────────────────────────────────────────────
# En Vercel, el CWD es la raíz del proyecto, no el directorio de la función.
MODEL_PATH  = os.path.join(os.path.dirname(__file__), '..', 'models', 'modelo_desercion_udi.pkl')
SCALER_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'escalador_udi.pkl')
MAX_FILE_SIZE = 40 * 1024 * 1024  # 40 MB

REQUIRED_COLUMNS = ['Ci Estudiante', 'Sigla Maestra', 'Cantidad S/R', 'Carrera']
NUMERIC_COLUMNS  = ['Cantidad S/R', 'Parcial1', 'Parcial2', 'Nota Acumulada', 'Porcentaje Asistencia']

# Features — deben coincidir con el pipeline de entrenamiento (splitter.py)
FEATURE_COLUMNS = [
    'Promedio_Parcial1',
    'Promedio_Parcial2',
    'Materias_Sin_Parcial1',
    'Materias_Sin_Parcial2',
    'Promedio_Clases_Tardias',
]

READ_CONFIGS = [
    {"sep": ";", "encoding": "latin1"},
    {"sep": ";", "encoding": "utf-8"},
    {"sep": ",", "encoding": "latin1"},
    {"sep": ",", "encoding": "utf-8"},
    {"sep": "\t", "encoding": "latin1"},
]

# ── Carga de modelos (una sola vez al iniciar el contenedor) ──────────────
_model  = None
_scaler = None
_artifacts_error = None

try:
    _model  = joblib.load(MODEL_PATH)
    _scaler = joblib.load(SCALER_PATH)
except Exception as e:
    _artifacts_error = str(e)

# ── App Flask ──────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})


def _security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options']        = 'DENY'
    return response


_CONTROL_CHARS_RE = re.compile(r'[\x00-\x1f]')


def _sanitize(value) -> str:
    s = str(value).strip()
    return _CONTROL_CHARS_RE.sub('', s)


def pipeline_wrangling(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    # Eliminar filas sin CI
    if 'Ci Estudiante' in df.columns:
        ci = df['Ci Estudiante'].astype(str).str.strip()
        df = df[df['Ci Estudiante'].notna() & (ci != '') & (ci != 'nan')]

    # Casteo numérico
    for col in NUMERIC_COLUMNS:
        if col in df.columns:
            df[col] = pd.to_numeric(
                df[col].astype(str).str.replace(',', '.', regex=False),
                errors='coerce',
            )

    def _moda(s):
        m = s.mode()
        return m.iloc[0] if len(m) > 0 else ''

    grouped = df.groupby('Ci Estudiante', as_index=False).agg(
        Promedio_Clases_Tardias=('Cantidad S/R', 'mean'),
        Carrera=('Carrera', _moda),
    )

    if 'Parcial1' in df.columns:
        p1 = df.groupby('Ci Estudiante', as_index=False).agg(
            Promedio_Parcial1=('Parcial1', 'mean'),
            Materias_Sin_Parcial1=('Parcial1', lambda x: int(x.isna().sum())),
        )
        grouped = grouped.merge(p1, on='Ci Estudiante', how='left')
    else:
        grouped['Promedio_Parcial1']     = 0.0
        grouped['Materias_Sin_Parcial1'] = 0

    if 'Parcial2' in df.columns:
        p2 = df.groupby('Ci Estudiante', as_index=False).agg(
            Promedio_Parcial2=('Parcial2', 'mean'),
            Materias_Sin_Parcial2=('Parcial2', lambda x: int(x.isna().sum())),
        )
        grouped = grouped.merge(p2, on='Ci Estudiante', how='left')
    else:
        grouped['Promedio_Parcial2']     = 0.0
        grouped['Materias_Sin_Parcial2'] = 0

    grouped['Carrera']       = grouped['Carrera'].apply(_sanitize)
    grouped['Ci Estudiante'] = grouped['Ci Estudiante'].apply(_sanitize)

    if len(grouped) == 0:
        raise ValueError("No se encontraron registros procesables")

    return grouped


def asignar_nivel_riesgo(prob: float) -> str:
    """
    Clasifica en cuatro bandas de riesgo.

    Umbral principal 0.45 validado por F2-Score y Youden (ver JUSTIFICATIVO_UMBRAL_DECISION.md).
    Con este umbral, Recall = 88.4% (vs 81.4% con 0.50 del modelo v1).

    verde:    prob < 0.45  → Sin Riesgo
    amarillo: 0.45 ≤ prob < 0.65  → Alerta Temprana
    naranja:  0.65 ≤ prob < 0.85  → Riesgo Alto
    rojo:     prob ≥ 0.85         → Riesgo Crítico
    """
    if prob < 0.45:
        return 'verde'
    elif prob < 0.65:
        return 'amarillo'
    elif prob < 0.85:
        return 'naranja'
    else:
        return 'rojo'


def calcular_carrera_mayor_riesgo(df_res: pd.DataFrame) -> str:
    alertas = df_res[df_res['nivel_riesgo'].isin(['naranja', 'rojo'])]
    if alertas.empty:
        return 'N/A'
    total  = df_res.groupby('carrera').size().rename('total')
    n_alerta = alertas.groupby('carrera').size().rename('alertas')
    ratio  = (n_alerta / total).dropna()
    return ratio.idxmax() if not ratio.empty else 'N/A'


@app.route('/api/predict', methods=['POST'])
def predict():
    print(f"[predict] Request recibido", flush=True)

    # ── Verificar modelos ──────────────────────────────────────────────────
    if _artifacts_error or _model is None or _scaler is None:
        print(f"[predict] Modelos no disponibles: {_artifacts_error}", flush=True)
        resp = make_response(jsonify({
            'error': 'Artefactos del modelo no disponibles. Ejecuta el pipeline de entrenamiento primero.',
            'detalle': _artifacts_error,
        }), 503)
        return _security_headers(resp)

    if 'file' not in request.files:
        resp = make_response(jsonify({'error': 'No se proporcionó ningún archivo'}), 422)
        return _security_headers(resp)

    file_bytes = request.files['file'].read()

    if len(file_bytes) > MAX_FILE_SIZE:
        resp = make_response(jsonify({'error': 'El archivo supera el límite de 40 MB'}), 413)
        return _security_headers(resp)

    try:
        # ── Parsear CSV ────────────────────────────────────────────────────
        df = None
        read_error = None
        for cfg in READ_CONFIGS:
            try:
                candidate = pd.read_csv(io.BytesIO(file_bytes), on_bad_lines='skip', **cfg)
                if len(candidate.columns) > 1:
                    df = candidate
                    break
            except Exception as e:
                read_error = e

        if df is None:
            resp = make_response(jsonify({'error': f'No se pudo parsear el CSV: {read_error}'}), 422)
            return _security_headers(resp)

        # ── Mapeo de columnas ──────────────────────────────────────────────
        mapping = detect_column_mapping(df)
        missing = get_missing_columns(mapping, REQUIRED_COLUMNS)
        if missing:
            resp = make_response(jsonify({
                'error': f'Columnas requeridas no encontradas: {missing}',
                'columnas_disponibles': list(df.columns),
                'sugerencia': 'El archivo debe tener: CI Estudiante, Sigla Materia, Cantidad S/R, Carrera',
            }), 422)
            return _security_headers(resp)

        df = apply_column_mapping(df, mapping)

        # ── Wrangling ──────────────────────────────────────────────────────
        try:
            df_perfiles = pipeline_wrangling(df)
        except ValueError as e:
            resp = make_response(jsonify({'error': str(e)}), 422)
            return _security_headers(resp)

        # Rellenar NaN en features
        for col in FEATURE_COLUMNS:
            if col in df_perfiles.columns:
                df_perfiles[col] = df_perfiles[col].fillna(0)

        # ── Predicción ─────────────────────────────────────────────────────
        import numpy as np
        X = df_perfiles[FEATURE_COLUMNS].values.astype(float)

        # Reemplazar NaN/inf antes de escalar (ej: columnas con coma decimal mal parseada)
        X = np.nan_to_num(X, nan=0.0, posinf=0.0, neginf=0.0)

        X_scaled = _scaler.transform(X)

        # El StandardScaler produce NaN cuando σ=0 en entrenamiento (ej: Materias_Sin_Parcial siempre 0).
        # En ese caso la feature no aporta información: reemplazamos NaN por 0 (neutro para el modelo).
        X_scaled = np.nan_to_num(X_scaled, nan=0.0, posinf=0.0, neginf=0.0)

        probs = _model.predict_proba(X_scaled)[:, 1]

        df_perfiles = df_perfiles.reset_index(drop=True)
        resultados = []
        for idx, row in df_perfiles.iterrows():
            prob  = float(probs[idx])
            nivel = asignar_nivel_riesgo(prob)
            # Bug 1 corregido: campos reales del pipeline
            # Bug 3 corregido: sin campo `semaforo` duplicado
            resultados.append({
                'ci_estudiante':           str(row['Ci Estudiante']),
                'carrera':                 str(row['Carrera']),
                'promedio_parcial1':       round(float(row.get('Promedio_Parcial1',  0) or 0), 2),
                'promedio_parcial2':       round(float(row.get('Promedio_Parcial2',  0) or 0), 2),
                'materias_sin_parcial1':   int(row.get('Materias_Sin_Parcial1', 0) or 0),
                'materias_sin_parcial2':   int(row.get('Materias_Sin_Parcial2', 0) or 0),
                'promedio_clases_tardias': round(float(row.get('Promedio_Clases_Tardias', 0) or 0), 2),
                'probabilidad_abandono':   round(prob, 4),
                'nivel_riesgo':            nivel,
            })

        resultados.sort(key=lambda x: x['probabilidad_abandono'], reverse=True)

        df_res   = pd.DataFrame(resultados)
        conteos  = df_res['nivel_riesgo'].value_counts().to_dict()
        resumen  = {
            'total_alumnos':        len(resultados),
            'verde':                int(conteos.get('verde',    0)),
            'amarillo':             int(conteos.get('amarillo', 0)),
            'naranja':              int(conteos.get('naranja',  0)),
            'rojo':                 int(conteos.get('rojo',     0)),
            'carrera_mayor_riesgo': calcular_carrera_mayor_riesgo(df_res),
        }

        resp = make_response(jsonify({'resultados': resultados, 'resumen': resumen}), 200)
        return _security_headers(resp)

    except Exception as e:
        tb = traceback.format_exc()
        print(f"[predict] ERROR COMPLETO:\n{tb}", flush=True)
        resp = make_response(jsonify({'error': f'Error interno: {str(e)}', 'detalle': tb}), 500)
        return _security_headers(resp)


# ── Healthcheck ────────────────────────────────────────────────────────────
@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'model_loaded': _model is not None}), 200


# Para Vercel: el runtime vercel-python espera encontrar `app` como objeto WSGI
# No se necesita gunicorn ni __main__ — Vercel lo gestiona directamente.
