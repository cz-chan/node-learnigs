---
status: in-progress
topic: API de likes para c12z (Astro + Vercel + Neon)
concepts:
  [
    astro-endpoints,
    serverless,
    neon,
    postgres,
    sql,
    cookies,
    httponly,
    uuid,
    idempotencia,
    unicode-nfc,
    fetch,
    debounce,
    optimistic-update,
  ]
level: mid (node/ts) · junior (sql)
mode: guided-feature
updated: 2026-10-18
---

## Agreement

Objetivo: la API de likes de `own-14-create-heart-for-c12z/docs.md` funcionando en own-14 y luego pasarla a c12z. Lo que aprendo: conectar un sitio estático con endpoints, db y cookie.
Tú: mapa colección→sección + buildPath(), Set de paths válidos, Neon (tabla + queries), astro:env, los 5 endpoints (validación, cookie, SQL, status codes), lógica del `<script>` de LikeButton (estado, fetch, debounce, pagehide/keepalive) y fetch de LikeCount.
Yo: colecciones .md de prueba, `likes.http`, Heart, HTML/CSS/aria/feedback de LikeButton y LikeCount (con helpers tipo `render(state)`), apoyo de sintaxis/API.
Hecho: todo `likes.http` responde como dice docs.md, y el like sobrevive a recargar.

    [LikeButton] ─PUT/DELETE/GET─▶ [api/likes/[...path].ts] ─SQL─▶ [Neon: likes]
    [LikeCount]  ─GET ?paths/?section▶ [api/likes/index.ts]  ─SQL─▶      TÚ
     UI: yo · lógica fetch: TÚ        TÚ  ├─ validar path ◀── Set paths válidos ◀── mapa + buildPath (TÚ)
                                           └─ cookie visitor (uuid)                                 (TÚ)
    [colecciones .md de prueba] yo

## Plan

- [x] 0. Setup: colecciones de prueba + `likes.http` (yo)
- [x] 1. Mapa colección→sección + `buildPath()` con NFC
- [x] 2. Neon: tabla `likes` + queries a mano (ON CONFLICT, count, GROUP BY, prefijo, EXPLAIN)
- [x] 3. `DATABASE_URL` en astro:env + conexión `@neondatabase/serverless`
- [ ] 3b. Adapter de likes: DTOs de entrada (los 3) + contrato (abstract class) + implementación Neon con zod ← actual
- [ ] 4. Set de paths válidos + secciones válidas (decidir antes: ¿`wip` acepta likes?)
- [ ] 5. `GET /api/likes/:path`
- [ ] 6. `PUT` + `DELETE` con cookie (decidir antes: Max-Age 6 o 12 meses)
- [ ] 7. `GET ?paths=` + `?section=` (los DTOs ya se hacen en 3b)
- [ ] 8a. Tú: lógica de LikeButton + LikeCount
- [ ] 8b. Yo: UI (Heart, markup, estilos, feedback, aria) y prueba end-to-end

## Current step

Paso 3b (en curso).

Por qué los 3 DTOs se hacen ahora y no en sus endpoints (5–7): el contrato `LikesDatasource` recibe DTOs en sus firmas (`getStatus(dto: ContentLikeDTO)`, `countByPaths(dto: LikesByPathsDTO)`, `countBySection(dto: LikesBySectionDTO)`), para que la datasource no pueda recibir nunca datos sin validar (un string suelto no compila). Si los DTOs no existen, el contrato no compila; por eso van antes que el contrato.

Nombres decididos (por la pregunta que hace cada petición): `ContentLikeDTO` (antes LikeTargetDTO; GET/PUT/DELETE `:path` + cookie), `LikesByPathsDTO` (`?paths=`), `LikesBySectionDTO` (`?section=`). Archivos: `content-like.dto.ts`, `likes-by-paths.dto.ts`, `likes-by-section.dto.ts`.

Hecho: estructura por feature `src/likes/{domain/{dtos/shared},infrastructure}`, `REGEX.contentPath` en `src/config/regex.ts`, `contentPathSchema` (decode → NFC → regex) en `dtos/shared/content-path.schema.ts`, y los 3 DTOs:
- `ContentLikeDTO`: visitorId uuid→null con `.catch`; path con `contentPathSchema`; constructor privado + `create()` → `[string, undefined] | [undefined, ContentLikeDTO]`.
- `LikesByPathsDTO`: split(",") → `z.array(contentPathSchema).min(1).max(50)` → dedupe con `[...new Set()]` después de normalizar. Probado: 2 paths, ñ, null/""/"a,b,"/51 → error, `"a,%61"` → `['a']`.
- `LikesBySectionDTO`: `contentPathSchema` → `.refine(includes en Object.values(COLLECTION_SECTIONS), mensaje)`. Probado con tsx: `biblioteca` y `behavior/dise%C3%B1o` ok; `behavior`, `notas-rapidas`, null → error. Pendiente: errata "musb" en el mensaje.

Siguiente, en orden:
1. ✅ Contrato `LikesDatasource` (`domain/likes.datasource.ts`, 5 métodos abstractos con DTOs + JSDoc de reglas: countByPaths rellena 0, countBySection solo ≥1 like, addLike visitorId nunca null) y salidas en `domain/schema/likes.schemas.ts` (`likeStatusSchema`, `addLikeSchema` con `created`, `likesCountSchema` = `z.record`). tsc ok salvo index.ts.
2. ✅ `getStatus` en `NeonLikesDatasource implements LikesDatasource` (count + EXISTS solo si hay visitorId; cada fila validada con `likeStatusSchema.pick(...).parse`). `likes/index.ts` con import. `health.ts` = banco de pruebas temporal (`?path=&visitor=` → DTO → `likesDatasource.getStatus`). Verificado 2026-10-16: sin cookie 2/false, A 2/true, notas+A 1/false, no-existe 0/false, visitor=hola 2/false, Biblioteca/X → 400.
3. ✅ `countByPaths` (`= ANY(${dto.paths})` + GROUP BY, filas validadas con `z.array(z.object({path,count}))` local, objeto con 0 para cada path pedido y luego se pisa con los reales). `health.ts` acepta `?paths=` además de `?path=`. Verificado 2026-10-17 (curl): 1 path → 2; 3 paths → los 3 con 0 donde no hay likes; duplicado → 1 clave; `dise%C3%B1o,dise%C3%B1o` → 1 clave `diseño`; `paths=` → 400.
4. ✅ `countBySection`: `` LIKE ${section + "/%"} `` (el `%` dentro del valor, no en el SQL) + GROUP BY, sin rellenar 0. Verificado 2026-10-17: `biblioteca` → 2 paths; `behavior/dise%C3%B1o` → `{}`; `notas-rapidas` → 400.
5. Mejora medida (2026-10-17): getStatus con cookie = 2 queries ≈ 110 ms vs 1 ≈ 55 ms (cada `sql` = 1 viaje HTTP a Neon). Versión de 1 query con `count(*) FILTER (WHERE visitor_id = …) > 0` probada contra dev (mismos resultados, null → false); el usuario la dejó comentada en el archivo como alternativa, no activa.
6. ✅ `addLike` (2026-10-18): guarda `CustomError.internal` si visitorId null → INSERT (columnas a mano) ON CONFLICT DO NOTHING RETURNING 1 → `created = rows.length > 0` → count después del insert → `addLikeSchema.parse({ count, liked: true, created })`. PUT en health.ts: `visitorId ?? randomUUID` (con if), un solo create, `like.created ? 201 : 200`. Verificado (curl, B): GET antes 18/false; PUT1 201 19/true/created:true; PUT2 200 19/true/created:false; GET después 19/true; Biblioteca/X → 400. (count 18: ~16 filas basura de uuids aleatorios de pruebas sin visitor; limpiar en dev si se quiere.)
7. Siguiente: `removeLike` (espejo de addLike: DELETE → count → `liked: false` fijo, siempre 200, docs.md:259). Decidir antes: visitorId null en removeLike ¿bug (500) o caso normal (no hay nada que borrar)? Luego DELETE en health.ts. Opcional "ir más allá" addLike en 1 viaje (trampa CTE/snapshot; alternativa `sql.transaction`). tsc: solo queda `dto` sin usar en removeLike.

Decidido (2026-10-16): PUT sin cookie → el endpoint (capa HTTP, backend) genera el uuid con `crypto.randomUUID()` y crea un `ContentLikeDTO` nuevo con él; `addLike` recibe ese DTO y Neon lanza error si `visitorId` es null. Tipos de salida en `domain/schema/likes.schemas.ts`. Los 0 de `?paths=` los rellena la datasource: el contrato promete "un número por cada path pedido" (`?section=` no rellena: no hay lista con la que comparar). docs l.161 actualizado.

Decidido (2026-10-17): `countBySection` NO rellena 0 (opción A): la datasource solo ve filas de la db, no sabe qué contenidos tiene la sección; el front hace `counts[path] ?? 0` con la lista que ya pinta. Descartado B (rellenar en back con el Set del paso 4).

Pendiente paso 6: el nombre de la cookie (`visitor`, docs l.108) en una constante compartida, usada al leer (`cookies.get`) y al crear (PUT). Hoy `health.ts` lee `?visitor=` (query param), no cookie.

Pendiente: errores con código 400/404 (mini-paso F) al añadir el Set en paso 4.

## Log

### 0. Setup — 2026-10-15

- Did (yo): `src/content.config.ts` con 6 colecciones de prueba (incluye `notes/aprendizajes-sobre-el-sueño`, `the-mom-test` en books y notes, un libro en `wip`), `src/config/collection-keys.ts`, `likes.http`.
- Stuck on: nothing.
- Lesson: el `id` de cada entrada es el nombre del archivo; con él y el mapa se construye el path.

### 1. Mapa colección→sección + ContentRoute — 2026-10-15

- Did: `COLLECTION_SECTIONS` con `satisfies Record<CollectionKey, string>` y la clase `ContentRoute` (`getPath`/`getLink`) con NFC, en `src/config/collection-keys.ts`.
- Stuck on: creó `CollectionKey = []` como valor, confundiendo el tipo existente con el mapa nuevo; y creía que NFC convertía `%C3%B1` en `ñ`.
- Solved by: se explicó tipo vs objeto con el ejemplo `designLaws → behavior/diseño`; probó `"dise%C3%B1o".normalize("NFC")` y vio que no cambia.
- Lesson: hay dos problemas distintos con la ñ en una URL. La codificación de URL (`%C3%B1`) se deshace con `decodeURIComponent`. Las dos formas Unicode de la misma letra (ñ compuesta o n + tilde combinable) se igualan con `normalize("NFC")`. Lo que llega del navegador necesita las dos cosas y en ese orden: primero decodificar, luego normalizar. Lo que sale de un archivo (el `id`) solo necesita NFC. Pista para la próxima: si ves `%` en un string, todavía no está decodificado.

### 2. Neon: tabla likes + queries — 2026-10-15

- Did: rama `dev` en Neon (sin auto-deletion), `src/db/schema.sql` (PK `(path, visitor_id)`), `src/db/queries.sql` con INSERT ON CONFLICT RETURNING (multi-fila), count, EXISTS, DELETE, GROUP BY + IN, LIKE de prefijo, EXPLAIN. Probado el error de uuid `'hola'`.
- Stuck on: guardó los paths con dominio (`https://c12z.io/...`); confundió `?paths=` con "likes de un visitor"; varias veces ejecutó solo parte de las queries o en otra rama.
- Solved by: traza de cómo el endpoint consulta con `biblioteca/the-mom-test` y Postgres no encuentra el string con dominio; borró las filas malas con DELETE + LIKE.
- Lesson: la db compara strings exactos: el path que se guarda y el que busca el endpoint tienen que salir de la misma función (`ContentRoute.getPath`), o el like existe pero el count da 0 sin ningún error. `?paths=` y `?section=` no miran el visitor: son totales para todos; solo `EXISTS` (liked) usa la cookie. `EXPLAIN` con `enable_seqscan = off` (en el mismo Run) muestra si una query puede usar el índice: con collation `C.UTF-8`, `LIKE 'biblioteca/%'` se convierte en el rango `>= 'biblioteca/' AND < 'biblioteca0'` y usa `likes_pkey`. Un uuid inválido hace que Postgres lance error: validar la cookie antes de consultar (paso 6).

### 3. Conexión Astro → Neon — 2026-10-16

- Did: schema `astro:env` (`DATABASE_URL`, server/secret), opción A (una variable; local = rama dev, Vercel = main), `src/lib/db.ts` con `neon()`, `api/health.ts` devuelve `{"count":4}` validado con zod. tsconfig → `astro/tsconfigs/strictest`.
- Stuck on: `loadEnvFile()` en db.ts (rompería en Vercel, no hay .env); TS2305 en `astro:env/server` (faltaba `astro sync`); `sql(\`…\`)` en vez de tagged template; query a nivel de módulo; dev server arrancado antes de cambiar `.env` (error "Wrong URL scheme"); `count` llegaba como string.
- Solved by: usar `astro:env`; `astro sync`; quitar paréntesis; mover query dentro del GET; reiniciar dev server; `::int`.
- Lesson: en Astro las variables las carga y valida Astro al arrancar, no tú: cambiar `.env` o el schema exige reiniciar el dev server y `astro sync` para los tipos. `` sql`…${v}` `` separa SQL y valores (parámetros $1) y es lo que evita inyección; `sql(`…`)` mezcla todo en un string. Postgres devuelve `bigint` y el driver lo da como string para no perder precisión: castear a `::int` en la query. Lo que devuelve la db es `any`: `as` solo promete el tipo, zod lo comprueba; con `noUncheckedIndexedAccess` `rows[0]` puede ser undefined.

### 3b. DTOs de entrada (en curso) — 2026-10-16

- Did: `contentPathSchema` compartido, `ContentLikeDTO`, `LikesByPathsDTO`, `LikesBySectionDTO`, `REGEX.contentPath`.
- Stuck on: arrow function con llaves sin `return` (devolvía undefined); array anidado en LikesByPaths; dedupe antes de decodificar; `.split("=")[1]` en section (searchParams.get ya da solo el valor → undefined → rechazaba todo); `refine` sin mensaje; campo `sections` en plural.
- Solved by: `return` / arrow sin llaves; desestructurar `{ paths }` en el constructor; mover el Set al final; quitar el transform; probar con `pnpm dlx tsx scratch/….ts`.
- Contrato: puso `likedAt` en la salida (columna de la db ≠ lo que promete el contrato); `z.object({count}).default(0)` en vez de `z.record`; comentario de countBySection copiado de countByPaths (decía que rellena 0); no entendía por qué addLike no admite null si el DTO sí → dos momentos del PUT (llega null válido / endpoint pone uuid antes de llamar).
- countByPaths / Postman (2026-10-17): Postman con `https://localhost:4321` → `SSL WRONG_VERSION_NUMBER` + 400 falso; el dev server de Astro es `http`. Antes había pensado que fallaba la db.
- countBySection (2026-10-17): pasó `{ sections }` al DTO (otra vez el plural → "received undefined"); query con `= ${section}/%` (el `/%` quedaba fuera del parámetro, como SQL); faltaba `GROUP BY` → NeonDbError. Preguntó por qué hace falta GROUP BY con una sola sección: la tabla tiene una fila por like.
- addLike (en curso, 2026-10-17): no sabía dónde se crea el uuid (→ endpoint, no datasource); pensó que RETURNING visitor_id servía para devolverlo (→ solo sirve para saber si hubo fila: `[]` = no insertó = created false); creía que visitorId no null = like ya existe (→ cookie ≠ like a ESTE path, el INSERT va siempre); puso `${}` en la lista de columnas.
- addLike (cerrado 2026-10-18): columnas con `${DB_COLUMNS.path}` (sigue siendo valor → `$1='path'`); `.parse(countNewRows)` sin `[0]`; PUT metido en el GET (rompía GET sin visitor y un GET no debe escribir); PUT con visitor devolvía "" (otra vez "cookie = ya dio like"); status con `getStatus(...) ? 200 : 201` (objeto siempre truthy → siempre 200). Pidió el flujo completo sin código: click → endpoint (uuid) → addLike (guarda, INSERT, created, count) → 201/200 + cookie → front. Entendió PUT/DELETE = estado final (idempotente), no toggle; el PUT duplicado solo pasa con front desfasado (2 pestañas, doble click, reintento).
- Lesson addLike: los nombres de columna van en el texto del SQL; `${}` solo ocupa sitio de datos (Postgres planifica antes de ver valores), da igual si el valor sale de una constante. `RETURNING 1` no es para leer datos: solo saber si hubo fila (`length`). Después de INSERT ON CONFLICT la fila existe siempre → `liked: true` fijo; `created` es lo único que distingue 201/200. Un objeto es truthy aunque tenga `false` dentro: comparar la propiedad, no el objeto. El PUT siempre llama a addLike; lo único condicional es qué uuid se usa. `sql` devuelve `any` → tsc no ve `parse(rows)` vs `parse(rows[0])`; solo lo ve zod en runtime.
- Lesson: normalizar (decode → NFC) siempre antes de comparar o deduplicar: `"behavior/dise%C3%B1o" !== "behavior/diseño"` y `"a,%61"` son el mismo path repetido. `[...new Set(x)]` es spread, no desestructurar. `refine` sin mensaje da el genérico "Invalid input" (no filtra nada, solo es poco útil). Con `exactOptionalPropertyTypes` el retorno de `create()` es una unión de tuplas; `??` da un valor por defecto, `!` solo le miente a ts. Un contrato sin cuerpo no puede expresar reglas como "rellena 0" o "visitorId no null": van en JSDoc encima del método. El contrato devuelve lo que necesita quien lo usa, no las columnas de la db. Validar cada fila con zod nada más recibirla (frontera), no arrastrar `any` hasta el return. `implements` vs `extends`: sin métodos con cuerpo en el contrato, implements (como el curso). Tener cookie ≠ haber dado like a ESTE path: liked sale de la db. Con el driver de Neon un array JS va como UN parámetro (`$1` = array entero): `IN (${arr})` compara cada path con el array completo y devuelve [] sin error; usar `= ANY(${arr})`. `count(*)` es agregado: aplasta N filas en 1; cualquier columna normal en el SELECT junto a él tiene que ir en GROUP BY (Postgres lo decide antes de mirar datos). Todo lo que va dentro de `${}` es UN valor: si el `%` del LIKE queda fuera, Postgres lo lee como operador. Con Neon serverless el coste está en el número de viajes (≈55 ms cada `sql`), no en la query: juntar queries > afinarlas. Un mismo dato tiene un nombre por capa: `visitor` (HTTP: query/cookie, lo eliges tú) → `visitorId` (DTO, camelCase) → `visitor_id` (columna, snake_case); el endpoint traduce en el borde y la datasource no sabe de dónde vino. Si un error dice SSL/TLS en local, mira `http` vs `https` en la URL antes que el código: la petición no llegó ni al handler.

## Where it lives in the repo

- `own-14-create-heart-for-c12z/docs.md` (design doc)
- `own-14-create-heart-for-c12z/src/content.config.ts`, `src/content/**`, `src/config/`
- `own-14-create-heart-for-c12z/likes.http`
- `own-14-create-heart-for-c12z/src/db/` (schema.sql, queries.sql, postgresql.types.md)
- `own-14-create-heart-for-c12z/src/lib/db.ts`, `src/pages/api/health.ts`, `astro.config.mjs`
- `own-14-create-heart-for-c12z/src/likes/` (domain/dtos, likes.datasource.ts, infrastructure, index.ts), `src/config/regex.ts`

## Course references (revisar antes de pedir ayuda)

- Paso 3: `11-serverless/netlify/functions/variables/index.ts`, `08.2-RESTFull-postgres/src/config/envs.ts`
- Pasos 5–7 validación: `08.2-RESTFull-postgres/src/domain/dtos/todos/create-todo.dto.ts`, `09.1-middleware-pagination/src/domain/dtos/shared/pagination.dto.ts`
- Pasos 5–7 errores→status: `08.2-RESTFull-postgres/src/domain/errors/custom.error.ts`, `src/presentation/middlewares/error.middleware.ts`
- Paso 6 uuid: `13-restAPI-websockets/src/config/uuid/uuid.adapter.ts`, `src/config/validators/uuid/uuid.validator.ts`
- Paso 8a: `13-restAPI-websockets/public/`, `12.1-frontend`

## Assets

- MDN — String.prototype.normalize(): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize (oficial)
- TypeScript 4.9 — operador satisfies: https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html (oficial)
- Postgres — INSERT (ON CONFLICT, RETURNING, multirow VALUES): https://www.postgresql.org/docs/current/sql-insert.html (oficial)
- Postgres — Using EXPLAIN: https://www.postgresql.org/docs/current/using-explain.html (oficial)
- Postgres — Index types (LIKE y collation): https://www.postgresql.org/docs/current/indexes-types.html (oficial)
- Postgres — Identifiers and Key Words (mayúsculas): https://www.postgresql.org/docs/current/sql-syntax-lexical.html (oficial)
- Postgres — Data types: https://www.postgresql.org/docs/current/datatype.html (oficial)
- Postgres — enable_seqscan: https://www.postgresql.org/docs/current/runtime-config-query.html (oficial)
- Neon — Branching: https://neon.com/docs/introduction/branching (oficial)
- Neon — Manage branches: https://neon.com/docs/manage/branches (oficial)
- Neon — SQL Editor: https://neon.com/docs/get-started/query-with-neon-sql-editor (oficial)
- Astro — Environment variables (astro:env): https://docs.astro.build/en/guides/environment-variables/ (oficial)
- Neon — Serverless driver: https://neon.com/docs/serverless/serverless-driver (oficial)
- Node — Environment variables (.env, --env-file, loadEnvFile): https://nodejs.org/api/environment_variables.html (oficial)
- TypeScript — noUncheckedIndexedAccess: https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess (oficial)
- Zod — Basics (parse/safeParse, z.infer): https://zod.dev/basics (oficial)
- Zod — API (uuid, coerce, transform, refine, pipe): https://zod.dev/api (oficial)
