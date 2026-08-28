# continuación del 08-RESTweb

esta es una continuación que añade las funcioanlidades de RESTfull donde puede ser tanto una api como una web pero he decidido separarlas para tener un mejor control de qués es y como se hace cada una de las partes (aunque esta contendrá a la anterior)

## Requisitos

- Node 24+ (ejecuta `.ts` directamente, en modo strip-only)
- pnpm 11 (el `devEngines` del package.json lo descarga solo si no lo tienes)
- Docker (para el Postgres, tanto de dev como de test)

Instalar dependencias: `pnpm install`

> OJO con los puertos: **el compose de dev y el de test publican los dos el 5432**. Nunca
> pueden estar levantados a la vez; los scripts `docker:dev` / `docker:test` ya tiran el otro
> antes de levantar el suyo.

---

## dev (paso a paso)

1. **Variables de entorno**: copia `.env.template` a `.env` y rellénalo.

   ```bash
   cp .env.template .env
   ```

   ```
   PORT=8080
   PUBLIC_PATH=public

   POSTGRES_URL="postgresql://postgres:<password>@localhost:5432/TODO"
   POSTGRES_USER=postgres
   POSTGRES_DB=TODO
   POSTGRES_PORT=5432
   POSTGRES_PASSWORD=<password>

   NODE_ENV=dev
   ```

   `POSTGRES_URL` tiene que cuadrar con `POSTGRES_USER` / `POSTGRES_DB` / `POSTGRES_PASSWORD`:
   docker crea la BD con esas tres, y Prisma se conecta con la URL. Si no coinciden, el
   contenedor arranca "healthy" y aun así te da `DRIVER.CONNECTION_FAILED`.

2. **Levantar la BD**:

   ```bash
   pnpm run docker:dev      # tira el compose de test si estuviera arriba y levanta el de dev
   # equivale a: docker compose up -d --wait
   ```

   `--wait` bloquea hasta que el healthcheck (`pg_isready`) pasa: sin eso, la app arranca antes
   que Postgres y la primera query peta.

3. **Emitir el contrato de Prisma y crear las tablas** (solo la primera vez, o cuando toques
   `src/prisma/contract.prisma`):

   ```bash
   pnpm run contract:emit           # regenera src/prisma/contract.json + contract.d.ts
   pnpm exec prisma db init         # crea las tablas y "firma" la BD con el hash del contrato
   ```

   - `db init` = bootstrap: crea lo que falta (solo operaciones aditivas) y escribe el marker.
   - Si la BD ya existe y solo has cambiado el contrato: `pnpm exec prisma db update`
     (camino rápido de dev, **no** deja migración en disco).
   - Comprobar que BD y contrato cuadran: `pnpm exec prisma db verify`.

4. **Arrancar la app**:

   ```bash
   pnpm dev
   ```

   Levanta docker, arranca `node --watch src/app.ts` y, al salir con Ctrl+C, el `trap`
   hace `docker compose stop`. El `predev` mata lo que hubiera ocupando el 8080.

5. Comprobar: `http://localhost:8080/api/todos` → `[]`

---

## build / producción (paso a paso)

1. **Emitir el contrato** si lo has tocado: `pnpm run contract:emit`

2. **Planificar la migración** (camino formal, el único válido para producción):

   ```bash
   pnpm exec prisma migration plan --name <nombre_del_cambio>
   ```

   Escribe un paquete en `migrations/app/<timestamp>_<nombre>/` (`migration.json`, `ops.json`,
   `migration.ts`). Eso **se commitea**: es lo replayable y revisable.

   > Ahora mismo el proyecto tiene **0 migraciones en disco** (`prisma migration list`): se ha
   > ido tirando de `db update`, que no deja historial. La primera vez que planifiques,
   > Prisma emitirá **dos** paquetes (uno de baseline `null → hash actual` y otro con el delta).
   > Es lo esperado, no un bug.

3. **Compilar**:

   ```bash
   pnpm build
   # rimraf ./dist && tsc -p tsconfig.build.json && pnpm run prisma:migrate:prod
   ```

   `tsconfig.build.json` recorta a `src/` y excluye `test/`, y gracias a
   `rewriteRelativeImportExtensions` los imports `./x.ts` salen en `dist/` como `./x.js`.

4. **Aplicar las migraciones a la BD de producción**:

   ```bash
   pnpm run prisma:migrate:prod                    # prisma db migrate
   pnpm exec prisma db migrate --db "$POSTGRES_URL"  # o apuntando a una URL concreta
   pnpm exec prisma db migrate --show              # preview: qué ruta seguiría, sin aplicar
   ```

   > **OJO**: `prisma migrate deploy` (sintaxis de Prisma 7) **ya no existe** en Prisma 8;
   > devuelve `CLI.UNKNOWN_COMMAND`. El comando es `prisma db migrate`.

5. **Arrancar**: `pnpm start` (hace el build y luego `node dist/app.js`)

---

## test (paso a paso)

Guía larga del _por qué_ de cada opción de jest: [`test.md`](./test.md).

1. **Crear `.env.test`** (BD distinta a la de dev, aquí `TODO-TEST`):

   ```
   PORT=3001
   PUBLIC_PATH=public

   POSTGRES_URL="postgresql://postgres:<password>@localhost:5432/TODO-TEST"
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=<password>
   POSTGRES_DB=TODO-TEST
   POSTGRES_PORT=5432

   NODE_ENV=test
   ```

2. **Levantar la BD de test**:

   ```bash
   pnpm run docker:test
   # docker compose down && docker compose -f docker-compose.test.yml --env-file .env.test up -d --wait
   ```

   Usa un compose aparte (`docker-compose.test.yml`) con otro `name:` y un **volumen nombrado**
   (`postgres-data-test`), no un bind mount: en macOS la carpeta local da
   `data directory "/var/lib/postgresql/data" has wrong ownership` y el contenedor se cae.

3. **Crear el esquema en la BD de test** (solo la primera vez, o tras cambiar el contrato):

   ```bash
   set -a; . ./.env.test; set +a          # carga POSTGRES_URL de .env.test en la shell
   pnpm exec prisma db init --db "$POSTGRES_URL"
   ```

   El `--db` es importante: sin él la CLI usa la URL de `.env` (la de dev) vía `prisma.config.ts`.

4. **Correr los tests**:

   ```bash
   pnpm test              # levanta docker de test + jest
   pnpm run test:watch    # modo watch
   pnpm run test:coverage # informe de cobertura en coverage/
   ```

   `NODE_OPTIONS="--experimental-vm-modules"` va dentro de los scripts y es **obligatorio**:
   es lo que enciende el soporte de ESM en el runtime de jest. Sin él, los `import` de los
   tests petan.

5. **Tipos de los tests** (jest NO type-checkea: `isolatedModules: true` pone a ts-jest en
   modo transpile-only):

   ```bash
   pnpm run typecheck     # tsc --noEmit
   ```

6. **Apagar la BD de test**:

   ```bash
   pnpm run docker:test:down
   docker compose -f docker-compose.test.yml --env-file .env.test down -v   # -v borra también los datos
   ```

### Chuleta de comandos

| Qué quiero                 | Comando                                      |
| -------------------------- | -------------------------------------------- |
| Instalar                   | `pnpm install`                               |
| BD de dev arriba           | `pnpm run docker:dev`                        |
| Desarrollar                | `pnpm dev`                                   |
| Regenerar contrato         | `pnpm run contract:emit`                     |
| Crear tablas (1ª vez)      | `pnpm exec prisma db init`                   |
| Sincronizar esquema en dev | `pnpm exec prisma db update`                 |
| ¿BD y contrato cuadran?    | `pnpm exec prisma db verify`                 |
| Planificar migración       | `pnpm exec prisma migration plan --name x`   |
| Ver migraciones en disco   | `pnpm exec prisma migration list`            |
| Aplicar migraciones        | `pnpm exec prisma db migrate`                |
| Compilar                   | `pnpm build`                                 |
| Arrancar compilado         | `pnpm start`                                 |
| BD de test arriba          | `pnpm run docker:test`                       |
| Tests                      | `pnpm test` / `test:watch` / `test:coverage` |
| Tipos                      | `pnpm run typecheck`                         |
| Apagar test                | `pnpm run docker:test:down`                  |

## Aclaración

No es que el servidor cambie según cuánto se actualice la pantalla. La diferencia real es qué devuelve:

- **Web server** (tradicional): responde con **HTML completo**. Cada petición → nueva página → recarga total.
- **REST server** (API): responde solo con **datos** (normalmente JSON), nunca HTML. El frontend (JS, con `fetch`/AJAX) recibe esos datos y decide actualizar solo el pedazo de UI que corresponde, sin recargar la página.

Es decir: el servidor REST no sabe nada de "recargar poco o mucho" — simplemente no manda vistas, manda datos. Quien controla si se actualiza toda la pantalla o solo una parte es el código del cliente (JS), no el servidor.

## Instalaciones

- [Express](https://expressjs.com/) pero otras librerías más modernas y con las mismas funcionalidades (aunque menos comunidad y plugins) es [Fastify](https://fastify.dev/)

- [Railway](https://railway.com/) para hacer el despliegue por ejemplo

- [Prisma](https://www.prisma.io/) para conexión entre Node y la DB de postgres

- Docker para crear las imágenes

-[compression](https://www.npmjs.com/package/compression)

## Ejemplos

- Como se usan las distintas APIREST con [themoviedb.org](https://developer.themoviedb.org/reference/getting-started)
