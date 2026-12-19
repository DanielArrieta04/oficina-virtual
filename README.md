# HQ Bogotá — Oficina Virtual de Agentes

Centro de mando local para prospectar negocios de Bogotá, preparar demos y revisar propuestas antes de aprobarlas.

## Arranque local

Requiere Node.js 20.19, 22.12 o 24 y npm. En Windows PowerShell se puede usar `npm.cmd`.

```powershell
Copy-Item .env.example .env
# Configura DATABASE_URL con la conexión PostgreSQL de desarrollo.
npm install
npm run db:migrate
npm run db:seed
npm run dev -- --port 3425
```

Abre [http://127.0.0.1:3425](http://127.0.0.1:3425). Prueba «Buscar clínicas estéticas en Usaquén sin web». El seed es idempotente y precarga tres propuestas ficticias.

- `GOOGLE_PLACES_API_KEY` habilita Text Search (New). Sin clave, las búsquedas generan fichas simuladas etiquetadas. En Google, el filtro de zona combina la consulta textual con un rectángulo de Bogotá.
- `OPENAI_API_KEY` habilita respuestas de agente basadas en sus perfiles Markdown. Opcionalmente define `OPENAI_MODEL`. Sin clave, las tareas y el chat usan respuestas locales predefinidas.
- Los servicios de cada demo son ejemplos para confirmar con el negocio. El CTA a WhatsApp se activa para fichas reales con un móvil colombiano.
- Los perfiles de `agents/` se editan en el drawer de cada agente y requieren acceso de escritura local. La oficina está pensada para ejecutarse en localhost. Las demos se pueden abrir por URL y la aprobación registra el visto bueno en PostgreSQL.
- `npm run lint` y `npm run build` verifican el código. La versión estática anterior sigue disponible en `index.html`.

## Integraciones

[Google Places Text Search (New)](https://developers.google.com/maps/documentation/places/web-service/text-search) · [OpenAI Responses API](https://platform.openai.com/docs/api-reference/responses)

En el lanzador, **Buscar** guarda resultados en la Bitácora de Arthur. **Enviar a Lara** genera la propuesta y la pasa a Kratos. **Lanzar misión** ejecuta ambas etapas. La prioridad indica si la ficha carece de web, enlaza un canal social o ya enlaza un dominio propio.

Configura `NEXT_PUBLIC_PUBLIC_URL` antes del build para usar el dominio público en los enlaces y en el pitch de WhatsApp. Copiar el mensaje no publica la demo ni envía WhatsApp.

La generación de demos usa Gemini 2.5 Flash con `GEMINI_API_KEY` o, en su ausencia, `GOOGLE_PLACES_API_KEY`. La clave debe permitir la Gemini Developer API. Si Gemini no está disponible durante la redacción, Lara usa contenido editorial local y registra el motivo. Kratos revisa el contenido generado y los enlaces antes de habilitar «Dar el Va». El formulario construye un mensaje de WhatsApp que el visitante decide abrir y enviar.

Ejecuta `npm run db:migrate` para incorporar el contenido y los horarios de las demos, y `npm run db:seed` para actualizar las fichas de muestra. El botón **Regenerar demo** vuelve a solicitar la revisión del contenido nuevo.

Lara guarda el estilo visual en el JSON de cada demo. El selector de la página permite comparar los cuatro diseños y compartir la variante elegida con `?estilo=editorial`, `bento`, `estudio` o `nocturno`. Cambiar de estilo en la página no consume Gemini.

**Regenerar demo** y **Regenerar todas las demos** requieren una `GEMINI_API_KEY` propia de Gemini. El lote recorre las demos existentes, informa el progreso y conserva el contenido si Gemini falla al redactar. Una variante nueva de una demo previamente lista debe pasar por Kratos para reemplazarla.

## Publicar las demos en Vercel

La oficina local y el escaparate usan PostgreSQL. SQLite se conserva como origen del importador. Para publicar, configura `DATABASE_URL` con la conexión PostgreSQL de Neon o Supabase y `NEXT_PUBLIC_PUBLIC_URL` con el origen HTTPS público de las demos. Conserva los parámetros TLS del proveedor. Usa la URL con pool para Vercel y, si el proveedor ofrece una conexión directa, configura `DIRECT_URL` para aplicar las migraciones.

Desde la carpeta que contiene `prisma/dev.db`:

```powershell
npx prisma generate
npm run db:sync -- --dry-run
# Define DATABASE_URL con la conexión PostgreSQL de destino en esta sesión.
# Opcionalmente define DIRECT_URL con la conexión directa del mismo proyecto.
npm run db:migrate
npm run db:sync
```

El importador lee SQLite en modo de solo lectura, dentro de una transacción consistente. Conserva las fichas y el contenido de sus demos según el slug y actualiza registros más antiguos que la copia local. Al repetirlo, los contadores nunca disminuyen. `SQLITE_SOURCE` permite indicar otra ruta de origen. La importación abarca fichas, demos y métricas.

En Vercel usa `npm run build`. Cuando `VERCEL=1`, la oficina y sus APIs privadas devuelven 404. Las demos, el tracking por POST y sus recursos estáticos siguen disponibles. El selector de edición se usa desde la oficina local. Para reflejar nuevos cambios locales en el escaparate, ejecuta de nuevo `npm run db:sync` con la conexión de destino.
