"""
Punto de entrada para Render (gunicorn) y desarrollo local.

Render ejecuta:  gunicorn --bind 0.0.0.0:$PORT api.app:app
Desarrollo local: python api/app.py
"""
from predict import app  # noqa: F401 — re-exporta la app Flask de predict.py

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
