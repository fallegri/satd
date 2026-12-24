# Nota de Reentrenamiento — SAT-UDI v2

## Mejora M1: RobustScaler en lugar de StandardScaler

### Problema con StandardScaler

El modelo v1 usa `StandardScaler`. El StandardScaler calcula media y desviación estándar de cada feature y escala todos los valores en función de esos parámetros. Esto es sensible a outliers: cuando un estudiante tiene `Parcial1 = 0` porque faltó al examen (no porque su nota sea cero), ese cero arrastra la media hacia abajo y distorsiona la escala para todos los demás estudiantes.

Esto es especialmente problemático en el dataset UDI porque:
- Los parciales no rendidos aparecen como `NaN` y se imputan como `0` antes de escalar.
- En cohortes pequeñas (una carrera con pocos alumnos), un puñado de ausentes puede sesgar la escala de toda la carrera.

### Solución: RobustScaler

`RobustScaler` usa la mediana y el rango intercuartílico (IQR) en lugar de la media y la desviación estándar. Los valores extremos (ceros por ausencia, notas muy altas por exoneración) tienen mucho menos impacto.

```python
from sklearn.preprocessing import RobustScaler

escalador = RobustScaler()
X_train_scaled = escalador.fit_transform(X_train)
```

### Pasos para reentrenar con RobustScaler

1. Preparar el entorno:
   ```bash
   pip install scikit-learn==1.3.2 pandas==2.1.4 joblib==1.3.2 numpy==1.26.2
   ```

2. Reemplazar en el pipeline de entrenamiento:
   ```python
   # Antes (v1):
   from sklearn.preprocessing import StandardScaler
   escalador = StandardScaler()

   # Después (v2):
   from sklearn.preprocessing import RobustScaler
   escalador = RobustScaler()
   ```

3. Reentrenar el modelo completo con el dataset histórico.

4. Guardar los nuevos artefactos:
   ```python
   import joblib
   joblib.dump(modelo, 'models/modelo_desercion_udi.pkl')
   joblib.dump(escalador, 'models/escalador_udi.pkl')
   ```

5. Los features de entrada deben ser exactamente estos (mismo orden):
   ```python
   FEATURE_COLUMNS = [
       'Promedio_Parcial1',
       'Promedio_Parcial2',
       'Materias_Sin_Parcial1',
       'Materias_Sin_Parcial2',
       'Promedio_Clases_Tardias',
   ]
   ```

6. Validar con métricas clave:
   - **Recall ≥ 0.884** (umbral 0.45 — ver Mejora M2)
   - **F2-Score**: pesa el Recall más que la Precisión (costo de falso negativo > costo de falso positivo)
   - **AUC-ROC** para comparar curvas con el modelo anterior

### Umbral de decisión (Mejora M2)

El umbral validado estadísticamente es **0.45**, no 0.50.

| Umbral | Recall | Precisión | F2-Score |
|--------|--------|-----------|----------|
| 0.50   | 81.4%  | ~72%      | 0.792    |
| 0.45   | 88.4%  | ~68%      | 0.837    |

La justificación es que el costo de no detectar a un estudiante en riesgo (falso negativo) es mayor que el costo de generar una alerta innecesaria (falso positivo). El F2-Score y el índice de Youden coinciden en 0.45 como umbral óptimo.

Bandas de riesgo v2:
- **verde**: `prob < 0.45`
- **amarillo**: `0.45 ≤ prob < 0.65`
- **naranja**: `0.65 ≤ prob < 0.85`
- **rojo**: `prob ≥ 0.85`
