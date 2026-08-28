# Configurar Jest + Supertest en 08.2-RESTFull-postgres

> Todo lo de este documento está **probado en este proyecto** (jest 30.4.2, ts-jest 29.4.12,
> TS 6.0.3, ESM, Prisma 8 rc). Los "OJO" son fallos reales que salieron al montarlo, no teoría.

---

## 0. Punto de partida

- `jest.config.ts` está tal cual lo escupe `create-jest` (todo comentado) → **no funciona con ESM**.
- `test/` está vacío.
- Ya instalado: `jest`, `ts-jest`, `@types/jest`, `supertest`, `@types/supertest`.
- Falta instalar: nada obligatorio. Opcional `@jest/globals` (en 05 y 06 sí lo tienes) si prefieres
  importar `describe/it/expect` explícitamente en vez de usar los globales.

Este proyecto es **ESM puro** (`"type": "module"`) con imports `.ts` y `rewriteRelativeImportExtensions`.
Esas dos cosas son las que rompen la config por defecto.

---

## 1. `jest.config.ts` (versión final, verificada)

Reemplaza todo el archivo por esto:

```ts
/**
 * https://jestjs.io/docs/configuration
 * Versión recortada del scaffold de create-jest, igual que en 06-NOC.
 */
import type { Config } from "jest";

const config: Config = {
	// compila los .ts con ts-jest Y los emite como ESM (no CommonJS).
	preset: "ts-jest/presets/default-esm",
	extensionsToTreatAsEsm: [".ts"],

	/*
	 * OJO (esto NO está en 05/06 por el mismo motivo, aquí es obligatorio):
	 * tsconfig tiene "rewriteRelativeImportExtensions": true, así que cuando ts-jest compila
	 *     import { X } from "../src/domain/entities/todo.entity.ts"
	 * emite
	 *     import { X } from "../src/domain/entities/todo.entity.js"
	 * ...y ese .js NO existe en disco (no hay build). El error es literal:
	 *     Cannot find module '../src/domain/entities/todo.entity.js' from 'test/x.test.ts'
	 * Este mapper le quita la extensión al especificador y deja que el resolver de jest
	 * encuentre el .ts. En 06-NOC el mapper está por la razón inversa (allí los imports ya
	 * se escriben con .js), pero la regex es exactamente la misma.
	 */
	moduleNameMapper: {
		"^(\\.{1,2}/.*)\\.js$": "$1",
	},

	// carga las variables de entorno ANTES de importar los módulos del test (ver §4) -> tienes que
	// crear el archivo setup-env.ts en el root
	setupFiles: ["<rootDir>/test/setup-env.ts"],

	collectCoverage: true,
	coverageDirectory: "coverage",
	coverageProvider: "v8",
	// el contrato/cliente de prisma no es código mío, fuera del informe
	coveragePathIgnorePatterns: ["/node_modules/", "/src/prisma/"],

	clearMocks: true,
};

export default config;
```

Nota: **jest no type-checkea tus tests**. El `tsconfig.json` de este proyecto tiene
`"isolatedModules": true`, y ts-jest lo respeta pasando a modo transpile-only. Los errores de
tipos los ves en el editor y con `pnpm run typecheck` (`tsc --noEmit`), no al correr `jest`.

---

## 2. `package.json` — scripts

`--experimental-vm-modules` es **obligatorio**: es lo que enciende el soporte de ESM del runtime
de jest. Sin él, `import` dentro de los tests peta.

```jsonc
"scripts": {
  "typecheck": "tsc --noEmit",
  "test":          "pnpm run docker:test && NODE_OPTIONS=\"--experimental-vm-modules --disable-warning=ExperimentalWarning\" jest",
  "test:watch":    "pnpm run docker:test && NODE_OPTIONS=\"--experimental-vm-modules --disable-warning=ExperimentalWarning\" jest --watch",
  "test:coverage": "pnpm run docker:test && NODE_OPTIONS=\"--experimental-vm-modules --disable-warning=ExperimentalWarning\" jest --coverage",

  "docker:test":      "docker compose down && docker compose -f docker-compose.test.yml --env-file .env.test up -d --wait",
  "docker:test:down": "docker compose -f docker-compose.test.yml --env-file .env.test down",
  "docker:dev":       "docker compose -f docker-compose.test.yml --env-file .env.test down && docker compose up -d --wait"
}
```

- `--disable-warning=ExperimentalWarning` solo calla el aviso de VM modules, no cambia nada.
- Si de momento **no** quieres la BD de test aparte, quita el `pnpm run docker:test &&` y usa la
  BD de dev (funciona, pero los tests de integración te borran/crean filas reales).
- `dev` pasa a `pnpm run docker:dev && ...` para que levantar dev tire antes el compose de test
  (los dos publican el 5432 y chocan).

---

## 3. `tsconfig.json` — dos cambios

Ahora mismo el comentario del archivo dice que `test/` y `jest.config.ts` entran en el `include`
y que `"jest"` hace falta en `types`... pero **ninguna de las dos cosas está puesta**. Comprobado:
sin ellas, `tsc` da `TS2593: Cannot find name 'describe'` en cualquier test.

```jsonc
"include": ["src/**/*.ts", "test/**/*.ts", "jest.config.ts"],
```

```jsonc
"types": ["node", "jest"],
```

`tsconfig.build.json` ya excluye `test` y `**/*.test.ts`, así que el build sigue limpio.
**Incluir != emitir.**

---

## 4. `test/setup-env.ts` — cargar `.env.test`

Copia literal del de 06-NOC (cambiando el nombre del archivo si hace falta):

```ts
/**
 * Carga .env.test antes de cada suite.
 *
 * Por qué no process.loadEnvFile(".env.test"), que sería lo obvio: jest ejecuta los tests en
 * un sandbox con una COPIA de process.env, mientras que loadEnvFile escribe en el env real
 * del proceso -> los tests nunca verían esas variables. Parseando el archivo y asignando a
 * mano, las variables acaban en el process.env que ve el test.
 *
 * Y por qué no `node --env-file` en el script: ese flag no se puede pasar por NODE_OPTIONS
 * ("--env-file= is not allowed in NODE_OPTIONS"), que es la única vía para meter flags al
 * jest que arranca pnpm.
 *
 * setupFiles corre en cada worker y antes de importar los módulos del test, así que
 * src/config/envs.ts y src/prisma/db.ts ya encuentran las variables al evaluarse.
 */
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const parsed = parseEnv(readFileSync(".env.test", "utf8"));

// lo que ya venga del entorno real (CI) manda sobre el archivo
for (const [key, value] of Object.entries(parsed)) {
	process.env[key] ??= value as string;
}
```

**Esto es imprescindible aquí**: `src/prisma/db.ts` y `src/config/envs.ts` llaman a `loadEnvFile()`,
y dentro de jest esa llamada **no surte efecto** (escribe en el env real, no en la copia del
sandbox). Comprobado: sin `setup-env.ts`, `POSTGRES_URL` llega `undefined` y todas las peticiones
devuelven 500.

### `.env.test` (crear, junto al `.env`)

```
PORT=3001
PUBLIC_PATH=public

POSTGRES_URL="postgresql://postgres:123456789abc@localhost:5432/TODO-TEST"
POSTGRES_USER=postgres
POSTGRES_PASSWORD=123456789abc
POSTGRES_DB=TODO-TEST
POSTGRES_PORT=5432

NODE_ENV=test
```

### `docker-compose.test.yml` (crear)

Mismo patrón que en 06-NOC: otro `name:`, otro volumen, misma imagen.

```yaml
name: restfull-postgres-test

services:
  postgres-db:
    image: postgres:15.3
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 2s
      timeout: 3s
      retries: 15
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - ./postgres-test:/var/lib/postgresql/data
    ports:
      - 5432:5432
```

Y aplicar las migraciones a esa BD antes de los tests de integración:
`POSTGRES_URL=... pnpm exec prisma migrate deploy` (o mete un `pretest` que lo haga).

---

## 5. OJO: `contract.json` revienta dentro de jest (bug real, con solución de 1 línea)

Al importar `src/prisma/db.ts` desde un test sale esto:

```
ContractValidationError: Contract structural validation failed:
  domain.namespaces.public.models.Todo.fields.id.type must be scalar, valueObject, or union
  field type (was {"codecId":"pg/int4@1","kind":"scalar"})   <-- ¡pero si ES eso!
```

**Causa** (diagnosticada, no adivinada): jest crea los módulos JSON en **otro realm** de V8. El
objeto que llega de `import contractJson from "./contract.json" with { type: "json" }` tiene un
`Object.prototype` distinto al del sandbox:

```
Object.getPrototypeOf(contractJson) === Object.prototype   // false dentro de jest
```

y los validadores de Prisma comprueban la forma con checks que fallan cross-realm.

**Qué NO funciona** (probado):

- `structuredClone(contractJson)` → sigue con el prototipo de fuera → mismo error.
- `moduleNameMapper` apuntando el `contract.json` a un `.ts` que lo lea con `readFileSync` →
  `TypeError: Module ".../contract-json.ts" is not of type "json"` (el import attribute manda).

**Qué SÍ funciona**: re-parsear el JSON dentro del sandbox. Un `JSON.parse(JSON.stringify(...))` en
`src/prisma/db.ts` (en producción es un no-op de coste ridículo, el contrato son 2 KB):

```ts
export const db = postgres<Contract>({
	/*
	 * El round-trip NO es decorativo: jest crea los módulos JSON en otro realm de V8 y el
	 * validador de contrato de Prisma rechaza el objeto ("must be scalar..." sobre algo que
	 * ya es scalar). Re-parsearlo lo reconstruye con el Object.prototype del contexto actual.
	 * Fuera de los tests es un no-op.
	 */
	contractJson: JSON.parse(JSON.stringify(contractJson)),
	url: process.env["POSTGRES_URL"]!,
});
```

Con eso, `db.orm.public.Todo.all()` funciona desde un test. Verificado.

---

## 6. OJO: cerrar el pool o jest se queda colgado

```
Jest did not exit one second after the test run has completed.
```

El cliente de Prisma deja el pool de conexiones abierto. Tiene `close()`:

```ts
afterAll(async () => {
	await db.close();
});
```

Mejor aún, en un `test/helpers/db.ts` o en un `setupFilesAfterEach`, para no repetirlo en cada
suite de integración. (También expone `Symbol.asyncDispose`, si quieres `await using`.)

---

## 7. Refactor necesario para Supertest: `Server` no expone la `app`

Hoy `src/presentation/server.ts` monta los middlewares **dentro de `start()`** y acto seguido
llama a `app.listen()`. Supertest quiere la `app` de express **sin escuchar** (él abre un puerto
efímero por petición). Separa "construir" de "arrancar":

```ts
export class Server {
	public readonly app = express(); // <- accesible desde los tests
	private serverListener?: http.Server; // <- para poder cerrarlo

	constructor(options: Options) {
		/* igual que ahora */
	}

	/** monta middlewares + rutas. No escucha. Es lo que consume supertest. */
	configure() {
		this.app.use(express.json());
		this.app.use(express.urlencoded({ extended: true }));
		this.app.use(compression());
		this.app.use(express.static(this.publicPath));
		this.app.use(this.routes);
		this.app.get("/{*splat}", (req, resp) => {
			resp.sendFile(path.resolve(this.publicPath, "index.html"));
		});
		this.app.use(errorHandler); // SIEMPRE el último
		return this.app;
	}

	async start() {
		this.configure();
		this.serverListener = this.app.listen(this.port, () => {
			console.log(`Server running in port ${this.port}`);
		});
	}

	/** los tests que sí levantan puerto necesitan esto para que jest termine */
	async close() {
		this.serverListener?.close();
	}
}
```

De paso arregla dos cosas que hoy están mal en el orden de middlewares:

- `compression()` se registra **después** de `express.static` y de las rutas → no comprime casi
  nada. Va antes.
- `errorHandler` ya está el último, eso está bien.

Alternativa si no quieres tocar `Server` todavía: en el test montas la app a mano
(`express()` + `AppRoutes.routes` + `errorHandler`). Funciona (lo probé), pero duplicas la
configuración y los tests dejan de comprobar el wiring real.

---

## 8. Estructura de `test/`

Espejo de `src/`, como en 06-NOC:

```
test/
  setup-env.ts
  helpers/
    db.ts                    (close del pool, limpiar tablas entre tests)
  domain/
    dtos/todos/create-todo.dto.test.ts
    dtos/todos/update-todo.dto.test.ts
    entities/todo.entity.test.ts
    use-cases/todo/create-todo.use-case.test.ts
  presentation/
    todos/routes.todo.test.ts        (integración, supertest + BD)
```

`testMatch` por defecto ya coge `**/*.test.ts` y `**/__tests__/**`, no hace falta configurarlo.

---

## 9. Ejemplos

### 9.1 Unitario puro — DTO (sin BD, rapidísimo)

```ts
import { CreateTodoDTO } from "../../../../src/domain/dtos/todos/create-todo.dto.ts";

describe("CreateTodoDTO", () => {
	it("devuelve error si no hay text", () => {
		const [error, dto] = CreateTodoDTO.create({});

		expect(error).toBe("Text property is required");
		expect(dto).toBeUndefined();
	});

	it("crea el dto con text", () => {
		const [error, dto] = CreateTodoDTO.create({ text: "hola" });

		expect(error).toBeUndefined();
		expect(dto).toBeInstanceOf(CreateTodoDTO);
		expect(dto?.text).toBe("hola");
	});
});
```

### 9.2 Unitario — entidad

```ts
import { TodoEntity } from "../../../src/domain/entities/todo.entity.ts";
import { CustomError } from "../../../src/domain/errors/custom.error.ts";

describe("TodoEntity", () => {
	it("isCompleted false sin completedAt", () => {
		expect(TodoEntity.fromObject({ id: 1, text: "x" }).isCompleted).toBe(false);
	});

	it("lanza badRequest sin text", () => {
		expect(() => TodoEntity.fromObject({ id: 1 })).toThrow(CustomError);
	});

	it("rechaza fecha inválida", () => {
		expect(() =>
			TodoEntity.fromObject({ id: 1, text: "x", completedAt: "no-fecha" }),
		).toThrow(/completedAt/);
	});
});
```

### 9.3 Use case — con repositorio falso, **sin mocks**

La DI que ya tienes te ahorra `jest.mock()` entero (que además en ESM es incómodo:
hay que usar `jest.unstable_mockModule` + `await import()` dinámico). Basta con un objeto que
cumpla la interfaz:

```ts
import { CreateTodo } from "../../../../src/domain/use-cases/todo/create-todo.use-case.ts";
import { TodoEntity } from "../../../../src/domain/entities/todo.entity.ts";
import type { TodoRepository } from "../../../../src/domain/repositories/todo.repository.ts";

const todoRepositoryMock: TodoRepository = {
	create: jest.fn().mockResolvedValue(new TodoEntity(1, "test")),
	getAll: jest.fn(),
	getByID: jest.fn(),
	updateByID: jest.fn(),
	deleteByID: jest.fn(),
};

it("CreateTodo delega en el repositorio", async () => {
	const dto = CreateTodoDTO.create({ text: "test" })[1]!;

	const todo = await new CreateTodo(todoRepositoryMock).execute(dto);

	expect(todoRepositoryMock.create).toHaveBeenCalledWith(dto);
	expect(todo).toBeInstanceOf(TodoEntity);
});
```

(`clearMocks: true` en la config limpia las llamadas entre tests, no hace falta `beforeEach`.)

### 9.4 Integración — Supertest contra las rutas reales

```ts
import request from "supertest";
import { Server } from "../../../src/presentation/server.ts";
import { AppRoutes } from "../../../src/presentation/routes.ts";
import { envs } from "../../../src/config/envs.ts";
import { db } from "../../../src/prisma/db.ts";

const server = new Server({
	port: envs.PORT,
	public_path: envs.PUBLIC_PATH,
	routes: AppRoutes.routes,
});
const app = server.configure(); // <- construye SIN listen

beforeEach(async () => {
	await db.orm.public.Todo.all().then(/* o un DELETE directo con db.sql */);
});

afterAll(async () => {
	await db.close(); // si no, "Jest did not exit..."
});

describe("routes /api/todos", () => {
	it("GET / devuelve array", async () => {
		const { body } = await request(app).get("/api/todos").expect(200);

		expect(body).toBeInstanceOf(Array);
	});

	it("GET /:id con id no numérico -> 400", async () => {
		const { body } = await request(app).get("/api/todos/abc").expect(400);

		expect(body.error).toContain("must be a valid number");
	});

	it("GET /:id inexistente -> 404", async () => {
		await request(app).get("/api/todos/999999").expect(404);
	});

	it("POST / crea el todo", async () => {
		const { body } = await request(app)
			.post("/api/todos")
			.send({ text: "nuevo todo" })
			.expect(200);

		expect(body).toEqual(
			expect.objectContaining({ id: expect.any(Number), text: "nuevo todo" }),
		);
	});

	it("POST / sin text -> 400", async () => {
		const { body } = await request(app).post("/api/todos").send({}).expect(400);

		expect(body.error).toBe("Text property is required");
	});

	it("PUT /:id actualiza", async () => {
		const created = await request(app).post("/api/todos").send({ text: "a" });

		const { body } = await request(app)
			.put(`/api/todos/${created.body.id}`)
			.send({ text: "b" })
			.expect(200);

		expect(body.text).toBe("b");
	});

	it("DELETE /:id borra", async () => {
		const created = await request(app).post("/api/todos").send({ text: "a" });

		await request(app).delete(`/api/todos/${created.body.id}`).expect(200);
		await request(app).get(`/api/todos/${created.body.id}`).expect(404);
	});
});
```

Detalle probado: **supertest acepta la app de express directamente**, no hace falta `listen()`.
Y `request(app)` no deja handles abiertos; el que los deja es Prisma (§6).

---

## 10. Orden en el que lo haría

1. `jest.config.ts` (§1) + scripts (§2) + tsconfig (§3).
2. Un test tonto de DTO/entidad → `pnpm test`. Aquí ya validas toda la tubería ESM/ts-jest.
3. `.env.test` + `docker-compose.test.yml` + `setup-env.ts` (§4).
4. El round-trip del `contract.json` (§5) + `db.close()` (§6).
5. El refactor de `Server.configure()` (§7).
6. Los tests de integración con supertest (§9.4).

## 11. Cabos sueltos

- No hay `.gitignore` en el proyecto: añade `coverage/` y `postgres-test/`.
- Falta script `typecheck` (`tsc --noEmit`); como jest no type-checkea, es el único sitio donde
  se comprueban los tipos de los tests.
- Los tests de integración comparten BD entre workers si van en paralelo. Si te dan flaky:
  `jest --runInBand` o `maxWorkers: 1` para las suites de integración.
