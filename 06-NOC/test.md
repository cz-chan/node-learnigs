# Por qué fallaban los tests (y cómo se arregló)

Notas de la sesión en la que se puso a funcionar `pnpm test` en este proyecto (ESM + TypeScript
+ jest + `.env.test` + docker). Fueron **tres fallos encadenados**: cada arreglo destapaba el
siguiente, así que el orden de abajo es el orden real en el que aparecieron.

---

## 1. `SyntaxError: Cannot use import statement outside a module`

### Síntoma

```
test/config/plugin/envs.plugin.test.ts:1
import { envs } from "../../../src/config/plugins/envs.js";
^^^^^^
SyntaxError: Cannot use import statement outside a module
```

### Causa

El script era:

```json
"test": "NODE_OPTIONS=--experimental-vm-modules pnpm run docker:test && jest"
```

En shell POSIX, una asignación inline delante de un comando (`VAR=x cmd`) crea la variable
**solo para ese comando**. Con `cmd1 && cmd2`, la asignación afecta a `cmd1` y nada más.

O sea: `NODE_OPTIONS` llegaba a `pnpm run docker:test` (donde no pinta nada) y `jest` arrancaba
**sin** `--experimental-vm-modules`. Sin ese flag jest no puede ejecutar módulos ESM, así que
carga el output de ts-jest (que es ESM, por el preset `ts-jest/presets/default-esm`) como si
fuera CommonJS → `require` se encuentra un `import` → error de sintaxis.

Detalle que despista: el mensaje de jest sugiere que falta configuración de TypeScript/ESM, pero
`jest.config.ts` estaba perfectamente. El problema estaba en el `package.json`.

### Solución

Mover la asignación justo delante del comando que la necesita:

```json
"test": "pnpm run docker:test && NODE_OPTIONS=--experimental-vm-modules jest",
"test:watch": "pnpm run docker:test && NODE_OPTIONS=--experimental-vm-modules jest --watch",
"test:coverage": "pnpm run docker:test && NODE_OPTIONS=--experimental-vm-modules jest --coverage"
```

---

## 2. `Missing env variable: PORT`

### Síntoma

Ya sin el error de ESM, la suite petaba al evaluar `src/config/plugins/envs.ts`: el módulo lee
las variables de entorno en el momento de importarse y ninguna existía.

### Causa

Nadie cargaba `.env.test` en el proceso de jest. En el proyecto no hay `dotenv` (se usa el
soporte nativo de Node), y el flag nativo `--env-file` **no se puede pasar por `NODE_OPTIONS`**:

```
node: --env-file= is not allowed in NODE_OPTIONS
```

Y `NODE_OPTIONS` es la única vía para meterle flags al `node` que arranca `jest` desde un script
de npm/pnpm.

> Nota: `--env-file` sí aparece en el script `docker:test`, pero ahí es un flag de **docker
> compose**, no de Node: sirve para sustituir `${VAR}` dentro de `docker-compose.test.yml`. Esas
> variables no llegan al proceso de jest.

### Intento fallido (interesante): `process.loadEnvFile()`

Lo primero que se probó fue un `setupFiles` con la API nativa:

```ts
process.loadEnvFile(".env.test"); // NO funciona dentro de jest
```

Y **seguía fallando con `Missing env variable: PORT`**. El motivo: jest ejecuta los tests en un
sandbox (`vm`) con una **copia** de `process.env`, mientras que `loadEnvFile` escribe en el
entorno real del proceso a nivel nativo (C++). El test lee la copia, que sigue vacía.

Esto explica de paso por qué `dotenv` sí funciona en un `setupFiles`: dotenv no toca el entorno
nativo, hace `process.env.KEY = value` sobre el objeto que ve el sandbox.

### Solución: `util.parseEnv` + asignación manual

Se replica lo que hace dotenv, pero con el parser nativo de Node (el mismo que usa
`--env-file`), sin dependencias. `test/setup-env.ts`:

```ts
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const parsed = parseEnv(readFileSync(".env.test", "utf8"));

// Las variables que ya vengan del entorno real (p. ej. en CI) mandan sobre el archivo.
for (const [key, value] of Object.entries(parsed)) {
	process.env[key] ??= value as string;
}
```

Registrado en `jest.config.ts`:

```ts
setupFiles: ["<rootDir>/test/setup-env.ts"],
```

`setupFiles` corre **en cada worker** y **antes** de importar los módulos del test, así que
`envs.ts` ya encuentra las variables cuando se evalúa.

---

## 3. Variables presentes pero inválidas

### Síntoma

Dos errores seguidos, ya con el env cargado:

```
Missing env variable: MAILER_EMAIL
```

y después, desde `getPassword`:

```
throw new Error();   // envs.ts:126, value.length < 16
```

### Causa

No era un problema de configuración sino de datos: `.env.test` tenía

```
MAILER_EMAIL=
MAILER_EMAIL_KEY=
```

y `envs.ts` valida que (a) ningún valor sea cadena vacía y (b) la contraseña tenga al menos 16
caracteres. Es decir, las validaciones hacían su trabajo.

### Solución

Rellenar con valores dummy que pasen las validaciones (son credenciales de test, no se usan
contra Gmail de verdad):

```
MAILER_EMAIL=test@test.com
MAILER_EMAIL_KEY=test-key-0123456789
```

La key necesita ≥ 16 caracteres por la regla de `getPassword`.

---

## 4. `pnpm test` se comía el entorno de dev

> Sesión posterior. Este ya no rompe los tests: rompe **el dev de después**.

### Síntoma

Con docker levantado y aparentemente correcto, `pnpm dev` no conectaba y Compass/TablePlus
daban error de autenticación con las credenciales de `.env`:

```
mongo:    AuthenticationFailed: SCRAM authentication failed, storedKey mismatch
postgres: FATAL: password authentication failed for user "postgres"
```

### Causa

Los dos compose compartían nombre de **proyecto**. Docker lo deduce del nombre de la carpeta
(`06-noc`) y con él construye el nombre de cada contenedor: `<proyecto>-<servicio>-<n>`. Los dos
ficheros apuntaban por tanto al mismo `06-noc-postgres-db-1`.

Así que al correr `pnpm test`, compose veía ese contenedor, lo consideraba **suyo**, detectaba
que la config no coincidía y lo **recreaba** con las variables de `.env.test`. El contenedor que
quedaba vivo era el de test — usuario y contraseña de test, base `NOC-TEST` — escuchando en el
5432 de siempre.

De ahí la confusión: `docker ps` mostraba contenedores arriba y con los nombres de siempre, pero
por dentro eran los del otro entorno. Los datos nunca se perdieron (los volúmenes sí estaban
separados: `./postgres` vs `./postgres-test`), lo que cambiaba en silencio era **a qué base
apuntaba el puerto**.

### Solución: nombre de proyecto explícito

Sustituir el `version:` obsoleto de cada compose (ignorado por Docker, y encima soltaba warning)
por un `name:` distinto:

```yaml
name: 06-noc-dev      # docker-compose.yml
name: 06-noc-test     # docker-compose.test.yml
```

Ahora son dos proyectos independientes, con red y contenedores propios:

```
06-noc-dev-postgres-db-1
06-noc-test-postgres-db-1
```

Ninguno adopta ni recrea al otro, y un `docker compose down` deja de tocar al vecino.

Como los puertos siguen siendo los mismos (5432 / 27017), **no pueden convivir**: el segundo en
arrancar fallaría con `port is already allocated`. Por eso cada script tumba al contrario antes
de levantarse:

```json
"docker:dev":  "docker compose -f docker-compose.test.yml --env-file .env.test down && docker compose up -d",
"dev":         "pnpm run docker:dev && tsx watch --clear-screen src/app.ts",
"docker:test": "docker compose down && docker compose -f docker-compose.test.yml --env-file .env.test up -d"
```

Resultado: `pnpm dev` y `pnpm test` se encargan solos. No hay que ejecutar nada antes.

### Paso único al migrar

Los contenedores creados con el nombre viejo quedan **huérfanos**: compose ya no los reconoce,
pero siguen vivos ocupando los puertos, así que el nuevo `up` falla. Hay que borrarlos apuntando
al proyecto antiguo a mano (una sola vez, no se repite):

```bash
docker compose -p 06-noc -f docker-compose.yml down
```

### Efecto colateral: volúmenes de Mongo

Los volúmenes **nombrados** llevan el proyecto en el nombre, así que al renombrar se crean vacíos:

| antes | ahora |
| --- | --- |
| `06-noc_mongo-data` | `06-noc-dev_mongo-data` |
| `06-noc_mongo-data-test` | `06-noc-test_mongo-data-test` |

Los viejos siguen ahí, huérfanos (`docker volume rm` para limpiarlos). Postgres **no** se ve
afectado: usa bind mounts (`./postgres`, `./postgres-test`), que son rutas del disco y no
dependen del nombre del proyecto — la tabla y las migraciones aplicadas se conservan.

### Y si la base está vacía

Un entorno recién creado no tiene tablas. Da `P2021 / The table public.LogModel does not exist`.
Se arregla aplicando las migraciones (lee `POSTGRES_URL` vía `prisma.config.ts`):

```bash
pnpm exec prisma migrate deploy
```

---

## Uso diario

```
pnpm dev             → dev arriba + app corriendo
pnpm test            → test arriba + tests
pnpm run docker:dev  → dev arriba, sin app
pnpm run docker:test → test arriba, sin tests
```

Al terminar jest los contenedores de test **se quedan arriba** (no hay `down` automático), así
que sigues en test hasta que lances `pnpm dev`. Con `pnpm test:watch`, ídem mientras corra.

### Saber en qué entorno estás

`docker ps` lo dice por el prefijo — que es justo lo que aportó el `name:`:

| Docker muestra | Entorno | Mongo/Postgres | Contraseña |
| --- | --- | --- | --- |
| `06-noc-dev-*` | dev | `NOC` | `123456` |
| `06-noc-test-*` | test | `NOC-TEST` | `123456789abc` |

### Compass y TablePlus

Los puertos son los mismos en ambos entornos, así que `localhost:27017` es ambiguo. Lo que sí
distingue son las credenciales: solo conecta la del entorno levantado, la otra da
`Authentication failed`. Conviene tener **dos conexiones guardadas** en cada cliente, en vez de
reescribir la contraseña a cada cambio:

```
Compass    NOC · dev     mongodb://chema:123456@localhost:27017/
           NOC · test    mongodb://chema:123456789abc@localhost:27017/

TablePlus  NOC · dev     127.0.0.1:5432  postgres / 123456          db NOC
           NOC · test    127.0.0.1:5432  postgres / 123456789abc    db NOC-TEST
```

Un `Authentication failed` deja así de ser un problema a resolver: es el cliente avisando de que
estás mirando el entorno equivocado. Que las contraseñas difieran es lo que impide conectarse a
la base que no toca sin enterarse.

### Lo que sigue mezclándose: los `.log`

`FileSystemDataSource` escribe en `logs/` a pelo (`file-system.datasource.ts:10-13`), ruta que no
depende de ninguna variable de entorno. Dev y test comparten esos tres ficheros:

| Destino | ¿Se mezclan dev y test? |
| --- | --- |
| Mongo | No — `NOC` vs `NOC-TEST` |
| Postgres | No — `NOC` vs `NOC-TEST` |
| Ficheros `.log` | **Sí** |

El campo `origin` de `LogEntity` dice qué fichero generó el log (`check-multiple-service.use-case`),
pero **no** el entorno. Pendiente, si molesta: que el datasource use `logs/` o `logs-test/` según
una env var, o añadir un campo `env` a la entidad.

---

## Resultado

```
Test Suites: 8 passed, 8 total
Tests:       24 passed, 24 total
```

## Resumen de archivos tocados

| Archivo | Cambio |
| --- | --- |
| `package.json` | `NODE_OPTIONS` movido delante de `jest`; scripts `docker:test` y `docker:test:down` |
| `test/setup-env.ts` | **nuevo**: carga `.env.test` con `util.parseEnv` nativo |
| `jest.config.ts` | añadido `setupFiles` apuntando al anterior |
| `.env.test` | valores dummy para `MAILER_EMAIL` y `MAILER_EMAIL_KEY` |
| `docker-compose.yml` | `version:` obsoleto → `name: 06-noc-dev` |
| `docker-compose.test.yml` | `version:` obsoleto → `name: 06-noc-test` |
| `package.json` | scripts `docker:dev` y `dev`; cada uno tumba el entorno contrario |

## Para recordar

- `VAR=x cmd1 && cmd2` → la variable solo llega a `cmd1`.
- `--env-file` no se admite en `NODE_OPTIONS`.
- `process.loadEnvFile()` no sirve dentro de jest: el sandbox usa una copia de `process.env`.
  El equivalente nativo válido es `util.parseEnv()` + asignar a mano.
- `--env-file` de docker compose ≠ `--env-file` de Node: el primero solo alimenta la
  sustitución de variables del compose file.
- Dos compose en la misma carpeta comparten nombre de proyecto y **se pisan los contenedores**.
  Un `name:` distinto en cada uno los separa.
- El nombre del proyecto forma parte del nombre de los volúmenes nombrados: renombrarlo equivale
  a empezar con volúmenes vacíos. Los bind mounts no se ven afectados.
- Mismos puertos ⇒ los entornos no pueden convivir; que cada script baje al otro antes de subir.
- Credenciales distintas por entorno = red de seguridad: si conecta, es el entorno que crees.
