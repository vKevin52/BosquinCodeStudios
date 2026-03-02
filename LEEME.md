# BosquinCodeStudios

Prototipo de aplicación web para edición básica de video.

## Qué hace
- Cargar un archivo de video local.
- Definir inicio y fin para recortar.
- Previsualizar el recorte.
- Agregar texto como marca de agua.
- Exportar el resultado como WebM.

## Ejecutar
```bash
python3 -m http.server 5173
```
Luego abre `http://localhost:5173`.

## Tecnologías
- HTML
- CSS
- JavaScript (MediaRecorder + Canvas API)

## Limitaciones actuales
- Exportación solo en WebM.
- No incluye timeline avanzada, múltiples pistas ni transiciones.
