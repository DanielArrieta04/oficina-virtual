# Oficina Virtual

Proyecto para organizar y automatizar el trabajo de un estudio que vende y desarrolla páginas web para negocios.

## Abrir la primera versión

Abre `index.html` en el navegador. Desde **Prospectos** puedes registrar una empresa, preparar un borrador de contacto y abrir un editor de demos. Las fichas y las demos guardadas se almacenan en el navegador. Los tres prospectos iniciales son ficticios.

- `index.html` contiene las pantallas y formularios.
- `src/oficina.js` gestiona el tablero, las fichas y el editor.
- `src/demos.js` contiene las plantillas y genera el HTML descargable.
- `src/demo-style.js` contiene los estilos adaptados de la página de constructora. `src/oficina.css` da estilo a la oficina.

## Próxima versión

Una oficina 2D con puestos para Coordinación, Prospección, Ventas, Producción y Revisión. La primera tarea será buscar negocios de un sector y una ciudad, guardar las fuentes en fichas, preparar borradores y generar una demo para la empresa elegida. Cada puesto mostrará su tarea, su estado y lo que entregó. El usuario aprueba los mensajes y las publicaciones.

El tablero y el editor actuales forman la base de ese flujo. La ejecución de los agentes y sus traspasos quedan pendientes de implementación.
