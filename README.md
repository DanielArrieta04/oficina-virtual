# HQ Bogotá — Oficina Virtual de Agentes

Centro de mando local para prospectar negocios de Bogotá, preparar demos y revisar propuestas antes de aprobarlas.

## Arranque local

Requiere Node.js 20.19, 22.12 o 24 y npm. En Windows PowerShell se puede usar `npm.cmd`.

```powershell
Copy-Item .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Prueba «Buscar clínicas estéticas en Usaquén sin web». El seed es idempotente y precarga tres propuestas ficticias.

- `GOOGLE_PLACES_API_KEY` habilita Text Search (New). Sin clave, las búsquedas generan fichas simuladas etiquetadas. En Google, el filtro de zona combina la consulta textual con un rectángulo de Bogotá.
- `OPENAI_API_KEY` habilita respuestas de agente basadas en sus perfiles Markdown. Opcionalmente define `OPENAI_MODEL`. Sin clave, las tareas y el chat usan respuestas locales predefinidas.
- Los servicios de cada demo son ejemplos para confirmar con el negocio. El CTA a WhatsApp se activa para fichas reales con un móvil colombiano.
- Los perfiles de `agents/` se editan en el drawer de cada agente y requieren acceso de escritura local. La oficina está pensada para ejecutarse en localhost. Las demos se pueden abrir por URL y la aprobación registra el visto bueno en SQLite.
- `npm run lint` y `npm run build` verifican el código. La versión estática anterior sigue disponible en `index.html`.

## Integraciones

[Google Places Text Search (New)](https://developers.google.com/maps/documentation/places/web-service/text-search) · [OpenAI Responses API](https://platform.openai.com/docs/api-reference/responses)
