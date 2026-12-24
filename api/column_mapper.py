"""
Detector y mapeador automático de columnas para el pipeline SAT-UDI.

Permite que el sistema funcione con CSVs que tengan variaciones en los
nombres de columnas (mayúsculas, espacios, acentos, abreviaciones,
o nombres sin espacios como CiEstudiante, NotaAcumulada, etc.).
"""

import re
import pandas as pd


# ---------------------------------------------------------------------------
# Definición de columnas requeridas con sus variantes conocidas
# Orden importante: las variantes más específicas van primero
# ---------------------------------------------------------------------------

COLUMN_VARIANTS: dict[str, list[str]] = {
    "Ci Estudiante": [
        "ci estudiante", "ci_estudiante", "ciestudiante",
        "carnet estudiante", "carnet_estudiante", "carnet",
        "id estudiante", "id_estudiante", "cedula estudiante",
        "cedula", "matricula", "documento",
        "ci",
    ],
    "Sigla Maestra": [
        "sigla maestra", "sigla_maestra", "siglamaestra",
        "codigo materia", "cod materia", "codigo_materia",
        "sigla", "asignatura", "codigo asignatura",
        "materia",
    ],
    "Nota Acumulada": [
        "nota acumulada", "nota_acumulada", "notaacumulada",
        "nota final", "nota_final", "notafinal",
        "calificacion final", "calificacion_final",
        "nota total", "nota_total",
        "nota", "calificacion",
    ],
    "Porcentaje Asistencia": [
        "porcentaje asistencia", "porcentaje_asistencia", "porcentajeasistencia",
        "% asistencia", "pct asistencia",
        "asistencia %", "asistencia",
        "asist",
    ],
    "Cantidad S/R": [
        "cantidad s/r", "cantidad_s/r", "cantidads/r",
        "cantidad s r", "cantidad_s_r",
        "sin razon", "sin razón", "sinrazon",
        "faltas sin razon", "inasistencias",
        "tardanzas", "clases tardias", "clases tardías",
        "s/r",
    ],
    "ABANDONO": [
        "abandono", "estado abandono", "estado_abandono",
        "retiro", "baja", "desercion", "deserción",
        "situacion", "situación",
        "estado",
    ],
    "Carrera": [
        "carrera", "programa academico", "programa_academico",
        "programa académico", "programa",
        "facultad", "departamento", "plan de estudios",
    ],
    # Notas parciales para detección temprana de deserción
    "Parcial1": [
        "p1", "parcial 1", "parcial1", "parcial_1",
        "nota parcial 1", "nota_parcial_1", "notaparcial1",
        "primer parcial", "1er parcial",
        "examen 1", "examen1",
    ],
    "Parcial2": [
        "p2", "parcial 2", "parcial2", "parcial_2",
        "nota parcial 2", "nota_parcial_2", "notaparcial2",
        "segundo parcial", "2do parcial",
        "examen 2", "examen2",
    ],
}


def _normalize(text: str) -> str:
    """Normaliza un string: minúsculas, sin acentos, sin espacios extra."""
    text = text.lower().strip()
    replacements = {
        'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u',
        'ä': 'a', 'ë': 'e', 'ï': 'i', 'ö': 'o', 'ü': 'u',
        'à': 'a', 'è': 'e', 'ì': 'i', 'ò': 'o', 'ù': 'u',
        'ñ': 'n',
    }
    for accented, plain in replacements.items():
        text = text.replace(accented, plain)
    text = re.sub(r'\s+', ' ', text)
    return text


def _normalize_no_spaces(text: str) -> str:
    """Normaliza eliminando también todos los espacios (para comparar CamelCase)."""
    return _normalize(text).replace(' ', '').replace('_', '').replace('/', '')


def detect_column_mapping(df: pd.DataFrame) -> dict[str, str]:
    """
    Detecta automáticamente qué columna del DataFrame corresponde a cada
    columna interna requerida por el pipeline.

    Estrategia de búsqueda (en orden de prioridad):
    1. Coincidencia exacta (case-insensitive, con acentos normalizados)
    2. Coincidencia exacta sin espacios/guiones (CiEstudiante == ci estudiante)
    3. Variantes conocidas (exactas)
    4. Variantes conocidas sin espacios
    5. Búsqueda parcial (solo si no hay ambigüedad)

    Args:
        df: DataFrame con las columnas originales del CSV.

    Returns:
        dict: {nombre_interno → nombre_real_en_df}
    """
    mapping: dict[str, str] = {}
    already_mapped: set[str] = set()  # columnas reales ya asignadas

    # Índices normalizados de las columnas del DataFrame
    df_cols_norm = {_normalize(col): col for col in df.columns}
    df_cols_norm_nospace = {_normalize_no_spaces(col): col for col in df.columns}

    for internal_name, variants in COLUMN_VARIANTS.items():
        internal_norm    = _normalize(internal_name)
        internal_norm_ns = _normalize_no_spaces(internal_name)

        # 1. Coincidencia exacta (con espacios normalizados)
        if internal_norm in df_cols_norm:
            real = df_cols_norm[internal_norm]
            if real not in already_mapped:
                mapping[internal_name] = real
                already_mapped.add(real)
                continue

        # 2. Coincidencia exacta sin espacios (CiEstudiante → Ci Estudiante)
        if internal_norm_ns in df_cols_norm_nospace:
            real = df_cols_norm_nospace[internal_norm_ns]
            if real not in already_mapped:
                mapping[internal_name] = real
                already_mapped.add(real)
                continue

        # 3. Variantes conocidas — exactas
        found = False
        for variant in variants:
            variant_norm = _normalize(variant)
            if variant_norm in df_cols_norm:
                real = df_cols_norm[variant_norm]
                if real not in already_mapped:
                    mapping[internal_name] = real
                    already_mapped.add(real)
                    found = True
                    break

        if found:
            continue

        # 4. Variantes conocidas — sin espacios
        for variant in variants:
            variant_norm_ns = _normalize_no_spaces(variant)
            if variant_norm_ns in df_cols_norm_nospace:
                real = df_cols_norm_nospace[variant_norm_ns]
                if real not in already_mapped:
                    mapping[internal_name] = real
                    already_mapped.add(real)
                    found = True
                    break

        if found:
            continue

        # 5. Búsqueda parcial — solo si la variante es suficientemente específica
        #    (longitud >= 4 para evitar falsos positivos con "ci", "sr", etc.)
        for variant in variants:
            variant_norm = _normalize(variant)
            if len(variant_norm.replace(' ', '')) < 4:
                continue
            for col_norm, col_real in df_cols_norm.items():
                if col_real in already_mapped:
                    continue
                if variant_norm in col_norm or col_norm in variant_norm:
                    mapping[internal_name] = col_real
                    already_mapped.add(col_real)
                    found = True
                    break
            if found:
                break

    return mapping


def apply_column_mapping(df: pd.DataFrame, mapping: dict[str, str]) -> pd.DataFrame:
    """Renombra las columnas del DataFrame según el mapeo detectado."""
    rename_map = {real: internal for internal, real in mapping.items()}
    return df.rename(columns=rename_map)


def get_missing_columns(mapping: dict[str, str], required: list[str]) -> list[str]:
    """Retorna las columnas requeridas que no se encontraron en el mapeo."""
    return [col for col in required if col not in mapping]


def report_mapping(df: pd.DataFrame, mapping: dict[str, str]) -> None:
    """Imprime en consola el mapeo detectado para trazabilidad."""
    print("[ColumnMapper] Mapeo de columnas detectado:")
    for internal, real in mapping.items():
        marker = "✓" if internal != real else "="
        print(f"  {marker} '{real}' → '{internal}'")

    unmapped = [col for col in df.columns if col not in mapping.values()]
    if unmapped:
        print(f"[ColumnMapper] Columnas ignoradas ({len(unmapped)}): {unmapped[:5]}{'...' if len(unmapped) > 5 else ''}")
