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

## Resultado

```
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
Cobertura envs.ts: 93.15 % stmts
```

## Resumen de archivos tocados

| Archivo | Cambio |
| --- | --- |
| `package.json` | `NODE_OPTIONS` movido delante de `jest`; scripts `docker:test` y `docker:test:down` |
| `test/setup-env.ts` | **nuevo**: carga `.env.test` con `util.parseEnv` nativo |
| `jest.config.ts` | añadido `setupFiles` apuntando al anterior |
| `.env.test` | valores dummy para `MAILER_EMAIL` y `MAILER_EMAIL_KEY` |

## Para recordar

- `VAR=x cmd1 && cmd2` → la variable solo llega a `cmd1`.
- `--env-file` no se admite en `NODE_OPTIONS`.
- `process.loadEnvFile()` no sirve dentro de jest: el sandbox usa una copia de `process.env`.
  El equivalente nativo válido es `util.parseEnv()` + asignar a mano.
- `--env-file` de docker compose ≠ `--env-file` de Node: el primero solo alimenta la
  sustitución de variables del compose file.
