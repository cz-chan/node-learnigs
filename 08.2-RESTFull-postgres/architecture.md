# Arquitectura — domain driven design con patrón repositorio y casos de uso

## 1. Qué problema resuelve esto

El punto de partida era un controlador que hacía `db.orm.public.Todo.all()` dentro del
handler de Express. Funciona, pero acopla tres cosas que cambian a ritmos distintos:

- **el transporte** (HTTP, Express) — cambia cuando cambias de framework;
- **las reglas de negocio** (qué es un Todo válido, cuándo es 404) — casi nunca cambian;
- **la persistencia** (Prisma, Postgres) — cambia cuando cambias de BD o de ORM.

Mezcladas, tocar una obliga a leer las otras dos. Separadas, cada capa se lee sola.

Esta sección del curso es **opcional pero recomendada**. No es la única forma de trabajar:
se puede resolver todo desde el controlador, desde el repositorio, o llamando a los casos
de uso directamente. Aquí está implementada **completa** para tener la guía de referencia.

---

## 2. El flujo de una petición

```
HTTP  →  Router  →  Controller  →  UseCase  →  TodoRepository (abstracta)
                         │                            │
                         │                            ▼
                         │                     TodoRepositoryImpl
                         │                            │
                         │                            ▼
                         │                    TodoDatasource (abstracta)
                         │                            │
                         │                            ▼
                         │                     TodoDatasourceImpl  →  Prisma  →  Postgres
                         │                            │
                         ▼                            ▼
                    resp.json()            throw CustomError(404, ...)
                                                      │
                                                      ▼
                                     Express 5 → next(err) → errorHandler → JSON con status
```

Dos caminos de salida, y **solo dos**: el feliz devuelve `resp.json()` desde el
controlador; el de error sale por el `errorHandler`, venga de donde venga. Ningún punto
intermedio escribe una respuesta HTTP.

---

## 3. Estructura de carpetas

```
src/
├── app.ts                          # arranque: envs + Server + AppRoutes
├── config/
│   └── envs.ts                     # validación de variables de entorno (falla al arrancar)
│
├── domain/                         # el núcleo: NO importa Express ni Prisma. Nunca.
│   ├── dtos/todos/
│   │   ├── create-todo.dto.ts      # valida el req.body de creación
│   │   └── update-todo.dto.ts      # valida el req.body de actualización + el id
│   ├── entities/
│   │   └── todo.entity.ts          # TodoEntity + fromObject()
│   ├── datasources/
│   │   └── todo.datasource.ts      # clase abstracta: qué se le puede pedir a un origen
│   ├── repositories/
│   │   └── todo.repository.ts      # clase abstracta: qué consume el dominio
│   ├── use-cases/todo/             # una acción de negocio por archivo
│   │   ├── get-all-todos.use-case.ts
│   │   ├── get-todo.use-case.ts
│   │   ├── create-todo.use-case.ts
│   │   ├── update-todo.use-case.ts
│   │   └── delete-todo.use-case.ts
│   └── errors/
│       └── custom.error.ts         # CustomError con statusCode
│
├── infrastructure/                 # implementaciones concretas
│   ├── datasources/
│   │   └── todo.datasource.implementation.ts   # el ÚNICO archivo que conoce Prisma
│   └── repositories/
│       └── rodo.repository.implementation.ts   # delega en el datasource
│
├── presentation/                   # Express: solo traduce HTTP ↔ dominio
│   ├── server.ts                   # middlewares, static, errorHandler, listen
│   ├── routes.ts                   # router raíz (/api/todos → TodoRoutes)
│   ├── middlewares/
│   │   └── error.middleware.ts     # punto único de salida de errores
│   └── todos/
│       ├── routes.todo.ts          # rutas + composición de dependencias
│       └── controller.todo.ts      # parsea entrada → llama caso de uso → resp.json
│
└── prisma/
    ├── contract.prisma / contract.json / contract.d.ts
    └── db.ts                       # cliente Prisma 8 (db.orm.public.Todo)
```

---

## 4. Las reglas, y el porqué de cada una

### 4.1 La dependencia apunta hacia adentro

`domain` no importa Express ni Prisma. `infrastructure` y `presentation` sí importan
`domain`. Es la única regla que, si se rompe, tira abajo todas las demás.

Comprobación rápida de que se sigue cumpliendo:

```bash
grep -rn "express\|prisma\|db.ts" src/domain/   # no debe devolver nada
```

Por eso `CustomError` vive en `domain/errors/` aunque hable de códigos HTTP: lo que el
dominio expresa es _"esto no existe"_ / _"esto que me mandas está mal"_. Que eso se cuente
como 404 y 400 lo decide `presentation/middlewares/error.middleware.ts`. El dominio nombra
el problema; la presentación elige el idioma en que se cuenta.

### 4.2 Abstracciones en `domain`, implementaciones en `infrastructure`

`TodoDatasource` y `TodoRepository` son **clases abstractas** en el dominio. Prisma solo
aparece en `TodoDatasourceImpl`. Cambiar Postgres por Mongo = reescribir un archivo.

### 4.3 Repositorio vs Datasource — por qué no son lo mismo

Es la duda que da esta arquitectura, porque hoy `TodoRepositoryImpl` es **literalmente**
cinco métodos que hacen `return this.datasource.X()`. Parece código muerto. La diferencia
no está en lo que hacen hoy, sino en lo que significan:

- **Datasource**: habla con _una_ fuente concreta (Prisma, un fichero, una API externa).
  Responde a _"¿de dónde salen los datos?"_.
- **Repository**: es lo que **consume el dominio**. Responde a _"¿qué puedo pedir?"_.
  Puede combinar varios datasources, cachear, o cambiar de fuente sin que el caso de uso
  se entere.

El día que quieras leer de caché y escribir en Postgres, o migrar de Prisma a otra cosa
gradualmente, el cambio entra **entero** en el repositorio y ni los casos de uso ni el
controlador se tocan. Mientras ese día no llegue, sí: es un passthrough. El coste es
cinco líneas; el beneficio es que la costura ya está abierta cuando la necesites.

**Cuándo saltárselo:** en un CRUD plano de un solo origen que sabes que no va a crecer,
el repositorio sobra y puedes inyectar el datasource directamente. Aquí está porque el
objetivo es la guía de referencia.

### 4.4 Inyección de dependencias por constructor

Nada de métodos estáticos ni de `new` dentro de las clases: el objeto se recibe desde
fuera. La composición ocurre en **un solo sitio**, `routes.todo.ts`:

```ts
const datasource = new TodoDatasourceImpl();
const todoRepo = new TodoRepositoryImpl(datasource);
const todoController = new TodoController(todoRepo);
```

Ese es el único punto del código que sabe que existe Prisma _y_ que existe Express a la
vez. Todo lo demás recibe interfaces.

### 4.5 Un caso de uso = una acción de negocio

Cada uno expone una única `execute(...)` y su interface de contrato. Hoy también son
passthroughs al repositorio, y la pregunta es la misma que en 4.3.

**Cuándo aportan de verdad:** cuando una acción necesita más de un paso — validar contra
otra entidad, mandar un email, escribir un log de auditoría, orquestar dos repositorios.
Ahí el caso de uso es el sitio natural y el controlador sigue siendo de tres líneas.

**Cuándo no:** CRUD plano de una sola entidad, como este. Se implementan igualmente
porque el objetivo es tener el patrón entero escrito.

### 4.6 Entidades, no filas

El controlador devuelve `TodoEntity`, no el objeto de Prisma. `fromObject()` es la
frontera: lo que entra es una fila cruda, lo que sale es algo con invariantes garantizadas
(`id` presente, `text` presente, `completedAt` parseado a `Temporal.PlainDateTime`).

`isCompleted` es un getter derivado de `completedAt` — no se guarda en BD. Eso es lo que
hace una entidad y no un tipo: comportamiento, no solo forma.

### 4.7 Dónde encaja el DTO: lo crea el controlador

Duda del apartado 5 del documento viejo, ya resuelta en el código. El DTO se construye en
el **controlador**, no en el caso de uso, porque es quien tiene el `req.body` (que en
Express es `any`) y quien sabe traducir "el body venía mal" a un 400.

El caso de uso recibe un DTO **ya validado** y puede confiar en él. Si el DTO se
construyera dentro del caso de uso, el dominio tendría que conocer la forma cruda de una
petición HTTP — justo lo que prohíbe 4.1.

Los DTOs devuelven la tupla `[error, dto]` en vez de lanzar. Es una decisión distinta a la
del resto del código (que lanza `CustomError`) y es deliberada: la validación de entrada
es un resultado esperado, no una excepción.

### 4.8 Errores: un único punto de salida

`CustomError` lleva el `statusCode`; `errorHandler` lo traduce a respuesta. Lo que **no**
es un `CustomError` se registra en el log y sale como 500 genérico: nunca se le manda al
cliente el error crudo de Prisma.

```ts
if (err instanceof CustomError)
	return resp.status(err.statusCode).json({ error: err.message });

console.error(err);
return resp.status(500).json({ error: "Internal server error" });
```

Detalle que cuesta una tarde si se pasa por alto: **el middleware de errores necesita los
4 parámetros** (`err, req, resp, next`). Express decide que un middleware es de errores
mirando `fn.length === 4`. Si se quita `next` porque no se usa, deja de recibir errores y
no avisa de nada. Y va registrado **el último**, después de las rutas: la pila se recorre
en orden de registro.

Se serializa `err.message`, no `err`. Un `Error` pasado por `JSON.stringify` da `{}`:
`message` y `stack` no son propiedades enumerables.

---

## 5. Decisiones específicas de este repo

Cosas que no salen del patrón sino del stack concreto, y que se olvidan entre repos.

### 5.1 Node en strip-only mode: nada de parameter properties

Node ejecuta el `.ts` borrando los tipos, **sin transpilar**. Una parameter property
(`constructor(private readonly x: T)`) no es un tipo que se pueda borrar: obliga a generar
un `this.x = x`, y eso strip-only no lo hace.

```ts
// ✗ ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
constructor(private readonly todoRepository: TodoRepository) {}

// ✓ declarar el campo y asignar a mano
private readonly todoRepository: TodoRepository;
constructor(todoRepository: TodoRepository) {
  this.todoRepository = todoRepository;
}
```

Afecta a todas las clases del repo (controlador, entidad, DTOs, repositorio, `CustomError`).
Mismo motivo por el que tampoco se pueden usar `enum` ni `namespace`.

### 5.2 Express 5: los handlers `async` ya son seguros

En Express 4 un handler `async` que rechazaba dejaba la promesa sin capturar → petición
colgada y `unhandledRejection`. De ahí el consejo, hoy obsoleto, de no usar `async` en los
handlers. Express 5 lo arregló en el core:

> "Request middleware and handlers that return rejected promises are now handled by
> forwarding the rejected value as an `Error` to the error handling middleware."
> — [Migrating to Express 5 → Rejected promises](https://expressjs.com/en/guide/migrating-5.html)

Por eso en `controller.todo.ts` no hay ni un `try/catch` ni un `.catch()`. Condición:
**el handler tiene que ser `async`**. Uno síncrono que lanza dentro de una promesa sin
`await` se sigue perdiendo.

### 5.3 Prisma 8: el accessor lleva namespace

`db.orm.public.Todo`, no `db.orm.Todo`.

### 5.4 `req.params.id` no es `string`

Es `string | string[] | undefined` en `@types/express` 5 — los wildcards (`{*splat}`)
pueden producir arrays. `parseId` acepta la unión y descarta los arrays.

Y valida con `Number.isInteger`, no con `isNaN`: `+"1.5"` y `+" "` pasan un `isNaN` sin
despeinarse.

### 5.5 La tupla `[error, dto]` no estrecha al desestructurar

```ts
const [error, createTodoDto] = CreateTodoDTO.create(req.body);
if (error) {
	/* aquí createTodoDto SIGUE siendo DTO | undefined */
}
```

Al desestructurar en dos consts, TS pierde la correlación entre las ramas de
`[string, undefined] | [undefined, DTO]`. Solo la mantiene si el discriminante es un tipo
**literal**, y `string` no lo es. Por eso se comprueba el DTO y se cubre el hueco con `??`:

```ts
if (!createTodoDto)
	throw CustomError.badRequest(error ?? "Invalid body for a todo");
```

---

## 6. Estado de la implementación

| #   | Pieza                                       | Estado |
| --- | ------------------------------------------- | ------ |
| 1   | DTOs (`create` / `update`)                  | ✅     |
| 2   | `TodoEntity` + `fromObject`                 | ✅     |
| 3   | `TodoDatasource` (abstracta)                | ✅     |
| 4   | `TodoRepository` (abstracta)                | ✅     |
| 5   | `TodoDatasourceImpl` con Prisma             | ✅     |
| 6   | `TodoRepositoryImpl` (delega)               | ✅     |
| 7   | Controlador usando el repositorio (DI)      | ✅     |
| 8   | Casos de uso uno a uno                      | ✅     |
| 9   | `CustomError` + `errorHandler` centralizado | ✅     |

Comprobado contra la BD real (`tsc --noEmit` limpio + smoke test de los 5 endpoints):

| Petición               | Respuesta                                 |
| ---------------------- | ----------------------------------------- |
| `GET /api/todos`       | 200, lista de `TodoEntity`                |
| `GET /api/todos/abc`   | 400 `The id "abc" must be a valid number` |
| `GET /api/todos/99999` | 404 `todo with id 99999 not found`        |
| `POST` sin `text`      | 400 `Text property is required`           |
| `PUT /api/todos/:id`   | 200, entidad actualizada                  |
| `DELETE` repetido      | 404                                       |

---

## 7. Deuda pendiente

Nada de esto rompe, pero está fichado:

- **`rodo.repository.implementation.ts`** — errata en el nombre del archivo, debería ser
  `todo.`. Renombrarlo toca 2 imports.
- **Código muerto en `todo.datasource.implementation.ts`** (líneas 36-37 y 54): los
  `if (!todo)` que van justo después de `await this.getByID(...)`. `getByID` ya lanza el
  404, así que no se alcanzan nunca.
- **`compression()` está registrado después de las rutas** (`server.ts:39`). Los
  middlewares solo afectan a lo que se registra **después** de ellos, así que ahora mismo
  no comprime ni las respuestas de la API ni los estáticos — solo el `sendFile` del
  catch-all. Debería ir arriba, junto a `express.json()`.
- **El catch-all `app.get("/{*splat}")`** devuelve `index.html` para cualquier GET no
  reconocido, incluidas rutas de API inexistentes. Un `GET /api/todoss` responde HTML con
  200 en vez de un 404 JSON. Falta un 404 propio para `/api/*` antes del catch-all.
- **Inconsistencia en `routes.todo.ts`**: dos rutas envuelven el handler
  (`(req, resp) => todoController.getTodos(req, resp)`) y tres lo pasan directo. Como los
  handlers son arrow functions de clase, el `this` ya va atado y los envoltorios sobran.
- **Controladores viejos sin borrar**: `controller.OLD.todo.ts` y
  `controller.domain-driven-design.todo.ts`.

---

## 8. Checklist para arrancar otro repo con esta arquitectura

Orden que funciona, de dentro hacia fuera. Cada paso compila sin necesitar el siguiente:

1. `domain/entities/` — la entidad y su `fromObject()`. Es el vocabulario; todo lo demás
   lo usa.
2. `domain/errors/custom.error.ts` — antes que nada que pueda fallar.
3. `domain/dtos/` — validación de entrada, tupla `[error, dto]`.
4. `domain/datasources/` y `domain/repositories/` — las dos abstractas. Misma firma al
   principio; es normal.
5. `infrastructure/datasources/` — la implementación con el ORM. **El único archivo que
   importa Prisma.** Aquí es donde se lanza `CustomError.notFound`.
6. `infrastructure/repositories/` — delega. Cinco líneas.
7. `domain/use-cases/` — uno por acción, con su interface.
8. `presentation/middlewares/error.middleware.ts` — los 4 parámetros.
9. `presentation/` — controlador de 3 líneas por handler, y la composición en el archivo
   de rutas.
10. Registrar `errorHandler` **el último** en `server.ts`.

Y la verificación final, que es la que dice si la arquitectura está bien montada:

```bash
grep -rn "express\|prisma" src/domain/    # silencio = correcto
grep -n "resp.status\|try {" src/presentation/todos/controller.todo.ts   # silencio = correcto
```

---

## 9. Sobre el testing (siguiente sección)

Las pruebas serán de **integración contra el servidor REST**, no unitarias sobre los casos
de uso. El motivo: los casos de uso de este repo son passthroughs (4.5), así que testearlos
aislados prueba el mock, no el código. Lo que sí aporta información es levantar el server,
pegarle a los endpoints y comprobar status + cuerpo — que es exactamente lo que hay en la
tabla del apartado 6.

Ventaja lateral de esta arquitectura para testing: como el controlador recibe el
repositorio por constructor, se le puede inyectar un `TodoRepository` falso sin tocar
Express. Sirven tanto las fuentes de esta sección como el código anterior sin dominio.

---

## Referencias

- [Migrating to Express 5](https://expressjs.com/en/guide/migrating-5.html) — rejected promises
- [Express — Error Handling](https://expressjs.com/en/guide/error-handling.html)
- [Express — Best Practices: Performance](https://expressjs.com/en/advanced/best-practice-performance/)
