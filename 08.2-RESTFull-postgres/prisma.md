# Prisma 8 (Prisma Next) + Temporal API — notas para mi yo del futuro

> Contexto: este proyecto usa **Prisma 8.0.0-rc.9** (la reescritura, "Prisma Next"), que
> NO se parece casi en nada a Prisma 7 y anteriores. Si vienes del curso con Prisma 7 en
> la cabeza, casi todo lo que sabías cambió de nombre o de sitio. Este documento explica
> qué está pasando y por qué tuve que configurar lo que configuré.
>
> Fecha: agosto 2026. Versión rc, así que puede que algo de esto envejezca mal.

---

## 1. El modelo mental: contract-first

Prisma 8 se resume en una frase: **editas un contrato, y el resto se genera solo.**

```
contract.prisma  ──[ contract emit ]──>  contract.json  +  contract.d.ts
   (lo escribo yo)                          (generados, NO tocar)
                                                  │
                                                  └──> los usa db.ts en runtime
```

- **`contract.prisma`** es la fuente de verdad. Es lo único que edito a mano.
- **`contract.json`** es el contrato en formato máquina: qué modelos, qué columnas, qué
  tipo nativo de Postgres, qué codec. Lo lee el runtime al arrancar.
- **`contract.d.ts`** son los tipos de TypeScript derivados del contrato. Es lo que hace
  que `db.orm.public.Todo` tenga autocompletado.

Los dos últimos se regeneran con `contract emit`. **Si edito el `.prisma` y no emito, los
tipos se quedan viejos** y TS me dirá cosas raras tipo "el modelo no existe".

---

## 2. Mapa de archivos de este proyecto

```
08.2-RESTFull-postgres/
├── prisma.config.ts          ← config del CLI. VA EN LA RAÍZ, no en src/
├── docker-compose.yml        ← el Postgres 15.3 local, puerto 5432
├── package.json              ← scripts SIN flags de Node (el porqué, en §5.2)
├── migrations/
│   ├── app/refs/db.json      ← el "marker": a qué hash de contrato está la BD
│   └── snapshots/<hash>/     ← copias del contrato indexadas por hash
└── src/
    ├── prisma/
    │   ├── contract.prisma   ← ✏️  LO ÚNICO QUE EDITO
    │   ├── contract.json     ← 🤖 generado
    │   ├── contract.d.ts     ← 🤖 generado
    │   └── db.ts             ← ✏️  lo escribí yo; aquí va el import del polyfill (§5.2)
    └── presentation/todos/
        └── controller.todo.ts
```

Detalle de `migrations/`: sólo tengo `refs/` y `snapshots/`, **no hay carpeta de migración
con SQL**. Eso es porque apliqué el esquema con `db update` (el camino rápido de
desarrollo, que no guarda historial) y no con `migration plan` (el camino formal). Ver §6.

---

## 3. Prisma 7 vs Prisma 8 — la tabla que me habría ahorrado horas

|                           | **Prisma 7 y anteriores**                       | **Prisma 8 (este proyecto)**                             |
| ------------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| Archivo de esquema        | `prisma/schema.prisma`                          | `src/prisma/contract.prisma`                             |
| Bloque `generator client` | obligatorio                                     | **no existe**                                            |
| Bloque `datasource db`    | obligatorio, con `url = env("DATABASE_URL")`    | **no existe**; la conexión va en `prisma.config.ts`      |
| Archivo de config         | no había                                        | `prisma.config.ts` en la raíz                            |
| Generar el cliente        | `npx prisma generate`                           | `pnpm prisma-cli contract emit`                          |
| Qué genera                | `node_modules/@prisma/client` (paquete)         | `contract.json` + `contract.d.ts` (archivos en mi repo)  |
| Importar el cliente       | `import { PrismaClient } from '@prisma/client'` | `import postgres from '@prisma/orm-postgres/runtime'`    |
| Instanciar                | `const prisma = new PrismaClient()`             | lo monto yo en `db.ts` (ver §4)                          |
| Migración de dev          | `npx prisma migrate dev --name x`               | `pnpm prisma-cli migration plan --name x` + `db migrate` |
| Sync rápido sin historial | `npx prisma db push`                            | `pnpm prisma-cli db update`                              |
| Leer muchos               | `prisma.todo.findMany()`                        | `db.orm.public.Todo.all()`                               |
| Leer uno                  | `prisma.todo.findUnique({ where: { id } })`     | `db.orm.public.Todo.first({ id })`                       |
| Crear                     | `prisma.todo.create({ data: {...} })`           | `db.orm.public.Todo.create({...})`                       |
| Actualizar                | `prisma.todo.update({ where, data })`           | `db.orm.public.Todo.where({ id }).update({...})`         |
| Borrar                    | `prisma.todo.delete({ where })`                 | `db.orm.public.Todo.where({ id }).delete()`              |
| Tipo de fecha             | `DateTime` → `Date` de JS                       | `Timestamp` → `Temporal.PlainDateTime` ⚠️                |
| Tipo de texto             | `String`                                        | `String` o `VarChar` (más pegado a Postgres)             |

**El cambio de filosofía**: en Prisma 7 el cliente era un paquete generado dentro de
`node_modules` y las queries eran objetos de configuración (`{ where, data, select }`).
En Prisma 8 el cliente son unos tipos en mi propio repo, y las queries son un **builder
encadenable** al estilo Drizzle/Kysely: cada método devuelve una colección nueva y el
verbo final (`.all()`, `.first()`, `.update()`) es el que dispara la SQL.

### Trampa que me comí: el accesor lleva namespace

```ts
db.orm.Todo; // ❌ no existe
db.orm.public.Todo; // ✅ hay que meter el namespace (el schema de Postgres)
```

La doc de la rc dice que la forma corta funciona con un solo namespace. En rc.9 **no me
funcionó**. Si veo un "property does not exist", probar metiendo `.public.`.

---

## 4. Lo que hubo que configurar (y por qué)

### 4.1 `prisma.config.ts` (raíz)

```ts
import { loadEnvFile } from "node:process";
loadEnvFile(); // ← ANTES de los imports de prisma

import { definePrismaConfig } from "@prisma/cli-engine";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";

export default definePrismaConfig({
	orm: ormConfig({
		contract: "./src/prisma/contract.prisma",
		db: { connection: process.env["POSTGRES_URL"]! },
	}),
});
```

Dos cosas importantes:

- El `loadEnvFile()` va **arriba del todo**, antes de importar nada de Prisma. Si no, la
  variable de entorno aún no existe cuando se evalúa el config.
- **Todas las rutas se resuelven desde donde está este archivo**, no desde donde ejecuto
  el comando. Por eso el contrato es `./src/prisma/contract.prisma`.

### 4.2 `src/prisma/db.ts` — el runtime

```ts
import "temporal-polyfill/global";   // ← OBLIGATORIO y el PRIMERO de todos (ver §5.2)
import { loadEnvFile } from "node:process";
loadEnvFile();

import postgres from "@prisma/orm-postgres/runtime";
import type { Contract } from "./contract.d.ts";
import contractJson from "./contract.json" with { type: "json" };

export const db = postgres<Contract>({
	contractJson,
	url: process.env["POSTGRES_URL"]!,
});
```

Esto en Prisma 7 no existía: allí `new PrismaClient()` y ya. Aquí **el contrato entra dos
veces**, y las dos hacen falta:

- `Contract` como **tipo** (`import type`) → es lo que da el autocompletado.
- `contractJson` como **valor** → es lo que el runtime lee para saber decodificar columnas.

El `with { type: "json" }` es _import attributes_ de ESM, obligatorio para importar JSON.
Funciona porque el tsconfig tiene `resolveJsonModule: true`.

### 4.3 `tsconfig.json` — los flags que importan

| Flag                                                                 | Por qué                                                                                                  |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `"target": "esnext"`                                                 | activa `lib.esnext.temporal.d.ts` → sin esto, `Temporal` ni siquiera existe como tipo                    |
| `"module": "nodenext"`                                               | ESM de verdad, necesario para el import de JSON con atributos                                            |
| `"resolveJsonModule": true`                                          | para importar `contract.json`                                                                            |
| `"exactOptionalPropertyTypes": true`                                 | **no lo pide Prisma, lo tenía yo** — pero cambia cómo hay que construir los objetos de update (ver §7.2) |
| `"allowImportingTsExtensions"` + `"rewriteRelativeImportExtensions"` | para poder escribir `./prisma/db.ts` en los imports                                                      |

### 4.4 `package.json` — sin flags (y por qué acabó así)

```json
"dev":   "pnpm predev && node --watch src/app.ts",
"start": "pnpm build && node dist/app.js"
```

**Limpios.** Durante un rato llevaron `--harmony-temporal`; ya no hace falta porque el
polyfill se importa desde `db.ts`. La historia completa está en §5.2, y merece leerla
porque el flag NO funcionaba con `--watch`.

Un apunte suelto: el `predev` mata el puerto **8080** pero la app sirve en el **3000**.
O actualizo el script, o no está limpiando nada.

### 4.5 Variables de entorno

`POSTGRES_URL` en el `.env` (no `DATABASE_URL`, aquí la llamé así). La usan tanto
`prisma.config.ts` como `db.ts`. El `docker-compose.yml` usa además `POSTGRES_USER`,
`POSTGRES_DB` y `POSTGRES_PASSWORD`.

---

## 5. La API Temporal — el gran tropiezo

### 5.1 Por qué aparece Temporal si yo no la pedí

Cadena completa, para que no se me olvide:

```
contract.prisma:  completedAt Timestamp?
        ↓  contract emit
contract.json:    "codecId": "pg/timestamp-temporal@1"
        ↓  ese codec declara
                  input/output: Temporal.PlainDateTime
        ↓
controller:       data.completedAt tiene que ser un PlainDateTime, NO un Date
```

**Prisma 8 abandonó `Date` para los tipos temporales.** El motivo es bueno: `timestamp` de
Postgres es fecha-hora **sin zona horaria**, y un `Date` de JS siempre es un instante UTC.
Al meter un `timestamp` en un `Date`, JS le pega el huso de la máquina y la hora cambia
según dónde corra el servidor. `Temporal.PlainDateTime` no tiene zona — es exactamente lo
que guarda la columna.

El mapeo completo en Postgres:

| Postgres      | Codec                       | Tipo JS                  |
| ------------- | --------------------------- | ------------------------ |
| `date`        | `pg/date-temporal@1`        | `Temporal.PlainDate`     |
| `timestamp`   | `pg/timestamp-temporal@1`   | `Temporal.PlainDateTime` |
| `timestamptz` | `pg/timestamptz-temporal@1` | `Temporal.Instant`       |
| `time`        | `pg/time-temporal@1`        | `Temporal.PlainTime`     |

### 5.2 Temporal no existe en Node todavía: la saga del flag vs el polyfill

Temporal es **Stage 3** del estándar: aprobada, pero no terminada de desplegar.

- **TypeScript ya la conoce** → por eso veo los tipos y los errores de compilación.
- **V8 ya la implementa** (mi Node v24.12 lleva V8 13.6) → pero **detrás de flag**.
- Sin activarla, `globalThis.Temporal` es `undefined` y todo peta en runtime.

```bash
node -e "console.log(typeof Temporal)"                    # undefined
node --harmony-temporal -e "console.log(typeof Temporal)" # object
```

**Y no es sólo para mi código.** El driver de Prisma
(`@prisma/orm-target-postgres/dist/column-types-*.mjs`) usa `Temporal` como **global** al
DECODIFICAR las filas, y no trae polyfill propio. Sin Temporal fallaría hasta un
`getTodos()` que devuelva un todo con `completedAt` no nulo — no sólo el update.

#### Primer intento: `--harmony-temporal` en los scripts. NO FUNCIONÓ.

Y falló de la peor manera posible: el comando llevaba el flag, pero el código no lo veía.

**Causa: `node --watch` NO propaga el flag al proceso hijo.** `--watch` levanta un proceso
hijo que es el que ejecuta de verdad tu código, y al hacerlo se deja `--harmony-temporal`
por el camino. Lo comprobé imprimiendo el `process.execArgv` del hijo: aparecen todos los
flags por defecto expandidos, y el mío no está.

```bash
# así se ve con qué flags corre DE VERDAD un servidor ya arrancado:
lsof -ti:3000 | xargs ps -o command -p
```

Las dos salidas obvias tampoco valen, las probé:

| Intento | Resultado |
|---|---|
| `NODE_OPTIONS='--harmony-temporal'` | ❌ `--harmony-temporal is not allowed in NODE_OPTIONS` (hay lista blanca) |
| `v8.setFlagsFromString('--harmony-temporal')` en el código | ❌ demasiado tarde: el global se crea al inicializar el contexto de V8 |
| quitar `--watch` | ✅ funcionaría, pero adiós al recargado automático |

#### Solución final: `temporal-polyfill`

```bash
pnpm add temporal-polyfill
```

```ts
// PRIMERA línea de src/prisma/db.ts
import "temporal-polyfill/global";
```

Tres detalles que importan:

1. **Tiene que ser el subpath `/global`.** Ese instala `Temporal` en `globalThis`, que es
   lo que necesita el driver de Prisma. Importar sólo el named export no valdría, porque
   el driver no importa nada — lee el global.
2. **Va en `db.ts`, no en `app.ts`.** Si lo pongo en `app.ts` cubro el servidor y nada
   más: un script de seed o un test que use `db.ts` directamente se quedaría sin polyfill.
   Poniéndolo en `db.ts`, todo lo que hable con la BD lo arrastra. El controller queda
   cubierto porque importa `db.ts`, y en ESM los imports se evalúan antes que el cuerpo.
3. **Por eso los scripts del `package.json` van limpios.** El polyfill es parte del
   programa y viaja con él: sirve igual en `dev` (ejecuta `src/app.ts`) que en `start`
   (ejecuta `dist/app.js`, porque `verbatimModuleSyntax` preserva el import al compilar).
   Un flag hay que acordarse de ponerlo en cada sitio donde arranques Node; un import no.

Comprobado que se comporta **idéntico** al Temporal nativo, incluido el rechazo del
sufijo `Z` con el mismo `RangeError`. Y compila limpio con `target: esnext`: la
declaración del polyfill no choca con la de `lib.esnext.temporal.d.ts`.

**El día que Node traiga Temporal de serie**: quitar el import y `pnpm remove
temporal-polyfill`. El código no cambia — la API es la misma, es un estándar.

### 5.3 Las rarezas de `PlainDateTime.from()` (probadas, no supuestas)

```
"2026-08-26T10:30:00Z"       -> ❌ RangeError    ← ¡el sufijo Z NO vale!
"2026-08-26T10:30:00"        -> ✅ 2026-08-26T10:30:00
"2026-08-26"                 -> ✅ 2026-08-26T00:00:00
"2026-08-26T10:30:00+02:00"  -> ✅ 2026-08-26T10:30:00   ← acepta el offset y lo DESCARTA
"cualquier cosa"             -> ❌ RangeError
```

Dos consecuencias prácticas:

1. **El `Z` es el caso peligroso**, porque es justo lo que produce
   `new Date().toISOString()` y lo que suele mandar un cliente. Tiene lógica: `Z` significa
   "instante UTC", y un `PlainDateTime` por definición no tiene zona. Si necesito aceptar
   `Z`, el campo debería ser `Timestamptz` → `Temporal.Instant`.
2. **`from()` LANZA, no devuelve `null`** como hacía `new Date("basura")` (que daba
   `Invalid Date`). Sin `try/catch`, un body malo tumba la petición con un 500.

### 5.4 Lo bueno: serializa solo

`Temporal` trae `toJSON()`, así que `resp.json(todo)` saca `"2026-08-26T10:30:00"` sin
hacer nada. Comprobado.

### 5.5 Alternativa si me harto de Temporal

Cambiar en `contract.prisma`: `Timestamp?` → `TimestampString?`. Eso usa el codec
`pg/timestamp-string@1` y todo pasa a ser `string`. La columna en Postgres sigue siendo
`timestamp`; sólo cambia cómo la representa el cliente. Sin polyfill y sin toda la
saga de §5.2 — a cambio de perder el tipado fuerte de fechas y volver a manejar strings.

---

## 6. Comandos del día a día

```bash
# 1. Levantar la BD
docker compose up -d

# 2. Después de tocar contract.prisma — SIEMPRE
pnpm prisma-cli contract emit          # regenera contract.json + contract.d.ts

# 3. Llevar el cambio a la base de datos — dos caminos:
pnpm prisma-cli db update              # rápido, dev, SIN historial de migraciones
pnpm prisma-cli db update --dry-run    # ...ver qué haría antes

pnpm prisma-cli migration plan --name añadir_campo_x   # formal, escribe migrations/app/<ts>_<slug>/
pnpm prisma-cli db migrate                             # aplica las pendientes

# 4. Comprobaciones
pnpm prisma-cli db verify              # ¿la BD real coincide con el contrato?
pnpm prisma-cli db schema              # ver el esquema en vivo

# 5. Arrancar
pnpm dev
```

**`db update` vs `migration plan`**: `db update` diffea contra la BD viva y aplica sin
dejar rastro. Vale para mi BD local y nada más — no sirve para producción ni para una BD
compartida, y no sabe hacer transformaciones de datos. `migration plan` diffea contra el
historial en disco y escribe un paquete de migración revisable. **Este proyecto va con
`db update`**, por eso `migrations/` sólo tiene `refs/` y `snapshots/`.

⚠️ **El equivalente a `prisma db push` en producción no existe a propósito.** Prisma 8 no
ofrece un camino de "sincroniza a prod sin migración".

---

## 7. Los cuatro errores que me comí, para reconocerlos rápido

### 7.1 `Type 'Date' is missing the following properties from type 'PlainDateTime'`

Intenté meter un `Date` en un campo `Timestamp`. Ver §5. Solución: `Temporal.PlainDateTime.from(...)`.

### 7.2 `Argument of type '{...}' is not assignable ... with 'exactOptionalPropertyTypes: true'`

`update()` recibe un `Partial<Todo>`, y con `exactOptionalPropertyTypes: true` **mandar
`undefined` explícito NO es lo mismo que omitir la clave**:

```ts
update({ text: undefined }); // ❌ error de tipos con el flag activado
update({}); // ✅ "no cambies nada"
```

Por eso en `updateTodo` construyo el objeto añadiendo claves condicionalmente en vez de
pasarlas todas de una. El tipo hay que anotarlo explícitamente, porque
`const data = {}` lo infiere como `{}` y luego no deja añadir nada.

### 7.3 `This comparison appears to be unintentional because the types 'PlainDateTime' and 'string' have no overlap`

Me pasó por tipar `req.body` con el tipo del objeto de salida. **Son dos formas distintas**:

|                          | qué es                         | tipo de `completedAt`    |
| ------------------------ | ------------------------------ | ------------------------ |
| `req.body`               | lo que manda el cliente (JSON) | `string`                 |
| el objeto del `update()` | lo que le doy a Prisma         | `Temporal.PlainDateTime` |

Todo el bloque de validación existe **precisamente para convertir de una a la otra**. Tipar
el body como si ya fuera la forma de salida es mentirle al compilador — y además el body
es `any` en Express, así que TS se cree cualquier cosa que le diga.

### 7.4 Un 400 "fecha inválida" con una fecha que está perfectamente bien

Síntoma: mando `completedAt=2026-08-06` por Postman y me responde
`"completedAt must be an ISO date-time without timezone"`. La fecha es válida — de hecho
parsea a `2026-08-06T00:00:00` sin problema.

**Causa real: `Temporal` no existía en el proceso.** En ese momento el proyecto iba con
`--harmony-temporal`, y el flag se perdía por el camino (toda la historia en §5.2). Sin
`Temporal`, la línea no lanza un `RangeError` de parseo — lanza
`ReferenceError: Temporal is not defined`. Y mi `catch { ... }` a pelo se lo tragaba y
respondía el 400 de "fecha mala", mintiéndole al cliente.

Dos lecciones que valen más que el bug en sí:

1. **Un `catch` sin filtrar convierte cualquier bug mío en culpa del cliente**, y me manda
   a depurar el sitio equivocado (estuve mirando la fecha, no el arranque de Node). El
   catch ahora hace `if (!(error instanceof RangeError)) throw error;` — sólo el
   RangeError significa "tu fecha no vale"; cualquier otra cosa sale como 500, que es lo
   honesto. **Capturar por tipo, no a bulto.**
2. **Cambiar el `package.json` no reinicia un servidor ya arrancado.** Si lo tenía
   corriendo de antes, sigue con la configuración vieja. Para ver con qué corre de verdad:

   ```bash
   lsof -ti:3000 | xargs ps -o command -p
   ```

Con el polyfill esto ya no puede volver a pasar por esta causa, porque el import va dentro
del código y no depende de cómo arranque Node. Pero el patrón del catch a bulto sí se
repite en cualquier sitio, así que ojo.

---

## 8. Pendiente / siguiente paso

- [ ] Migrar `getTodos` y `getTodoById` a `db` (siguen con el array `todos` en memoria).
- [ ] Borrar el array mock `todos` cuando lo anterior esté hecho.
- [ ] Sacar la validación a **DTOs**. La idea: una clase con constructor privado y un
      `static create(props): [error?, dto?]`. Como una clase en TS es **tipo y valor a la
      vez**, sustituye al `type` suelto Y valida en runtime (un `type` se borra al
      compilar y no valida nada). Con el constructor privado, tener una instancia en la
      mano ya demuestra que pasó la validación.
- [ ] `createTodo` tiene un bug: valida `if (!text)` **después** de haber insertado en BD.
- [ ] Revisar el `predev`: mata el 8080 pero la app sirve en el 3000.
- [ ] (algún día) Cuando Node traiga `Temporal` de serie: quitar el import de `db.ts` y
      `pnpm remove temporal-polyfill`. Nada más — la API es idéntica.

---

## 9. Avisos sobre las fuentes

- La skill local (`.claude/skills/prisma-8/`) documenta los paquetes como `@internal/*`
  (p.ej. `@internal/postgres/runtime`). **Este proyecto usa `@prisma/*`**
  (`@prisma/orm-postgres`, `@prisma/cli-engine`). Los nombres cambiaron; el contenido
  conceptual de la skill sigue valiendo.
- Es una **release candidate**. La doc y el comportamiento real no siempre coinciden — el
  caso del accesor con namespace (§3) es un ejemplo. Ante la duda, mirar los `.d.ts`
  reales en `node_modules/.pnpm/@prisma+orm-*/`.
