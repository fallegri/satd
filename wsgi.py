"""
Punto de entrada para gunicorn en Render.
Ejecutado desde la raíz del repositorio:
    gunicorn --bind 0.0.0.0:$PORT wsgi:app
"""
import os
import sys

# Agregar el directorio api/ al path para que predict.py pueda importar column_mapper.py
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'api'))

from predict import app  # noqa: E402
