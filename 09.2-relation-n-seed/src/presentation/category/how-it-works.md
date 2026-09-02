# Cómo funcionan y cómo se relacionan estos ficheros

## La idea en una frase

Un cliente entra por una **puerta** (`routes.ts`), la atiende un **camarero**
(`controller.ts`) que comprueba que lo que pide está en la carta, y el trabajo de verdad lo hace el
**cocinero** (`category.service.ts`), que es el único que cocina (Mongo).

El camarero no cocina y el cocinero no habla con el cliente. Si mezclas esas dos cosas,
acabas con lógica de negocio dentro de un `resp.json()` y ya no puedes reutilizar ni testear nada.

Tres piezas, tres responsabilidades. La regla es que **cada una solo conoce a la siguiente**, nunca al revés.

| Fichero                           | Responsabilidad                                                                                       | Lo que **NO** hace                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `routes.ts`                       | _Qué_ endpoints existen y _dónde_ se accede. Monta las dependencias.                                  | No sabe nada de HTTP body ni de la base de datos           |
| `controller.ts`                   | Traduce HTTP ↔ dominio: lee la request, valida con DTOs, responde y mapea errores a códigos de estado | No tiene lógica de negocio ni toca los modelos de Mongoose |
| `../services/category.service.ts` | La funcionalidad real: consultas a Mongo, reglas de negocio, lanzar `CustomError`                     | No conoce `req` ni `resp`. No sabe que existe Express      |

## El flujo de una petición

```
POST /api/categories
        │
        ▼
presentation/routes.ts        ← monta "/api/categories" → CategoryRoutes
        │
        ▼
category/routes.ts            ← router.post("/", controller.createCategory)
        │
        ▼
category/controller.ts        ← CreateCategoryDTO.create(req.body)
        │                        si falla → 400, y no se sigue
        ▼
services/category.service.ts  ← CategoryModel.create(...) / .find(...)
        │                        si algo va mal → throw CustomError
        ▼
category/controller.ts        ← catch → handleError → resp.status(...).json(...)
        │
        ▼
                                 respuesta JSON
```

La ida es **routes → controller → service** y la vuelta es el valor devuelto (o el error lanzado)
subiendo por la misma cadena: **service -> controller -> routes**.

## Inyección de dependencias: por qué se instancia en `routes.ts`

`routes.ts` es la capa más alta y la única que puede conocer `envs`. Ahí se crean los objetos
y se van pasando hacia abajo por constructor:

```ts
const categoryService = new CategoryService(); // el service no conoce envs
const controller = new CategoryController(categoryService);
router.post("/", controller.createCategory);
```

Así el service y el controller **no tienen dependencias ocultas**: reciben lo que necesitan y los haces
testeables. Es el mismo patrón que en `auth/routes.ts`, donde se construyen `JWTGenerator`,
`EmailService` y `AuthService` antes de montar el `AuthController`.

Ojo con pasar los handlers como callback (`router.post("/", controller.createCategory)`): pierden el
`this` si son métodos normales del prototype. Por eso en los controllers los métodos se declaran como
**arrow functions de instancia** (`createCategory = async (req, resp) => {}`), que llevan el `this`
puesto de fábrica -> para saber más sobre arrow y "clásica": `09-user-store/docs/clases-thjis-y-arrow.md`

## Quién lanza los errores y quién los traduce

- El **service** conoce el motivo del fallo (categoría duplicada, no existe...) → crea y lanza
  `CustomError.badRequest(...)`, `CustomError.notFound(...)`.
- El **controller** captura y traduce a HTTP con su `handleError` privado: si es `CustomError` usa su
  `statusCode`; si no, log y `500` genérico.

El controller no inventa `CustomError` de negocio; el service no devuelve códigos HTTP.

## Dónde encajan DTOs, modelos y middlewares

- **DTOs** (`domain/dtos/`): validan y dan forma a `req.body` antes de llegar al service.
  Devuelven `[error, dto]`, así el controller corta con un `400` sin necesidad de try/catch.
- **Modelos** (`data/mongodb/models/category.model.ts`): el schema de Mongoose. Solo lo usa el service.
  `Category` tiene una referencia `user` al modelo `User`, así que cada categoría pertenece a alguien.
- **Middleware de auth**: se coloca en `routes.ts`, _delante_ del handler
  (`router.post("/", authMiddleware.validateJWT, controller.createCategory)`). Valida el JWT y adjunta
  el usuario a la request, para que el controller pueda pasárselo al service y guardar el `user` de
  la categoría.

## Estado actual

`routes.ts`, `controller.ts` y `category.service.ts` están **vacíos** y `/api/categories` todavía no
se monta en `presentation/routes.ts`. Lo de arriba es el contrato que van a cumplir, siguiendo el
mismo patrón ya implementado en `presentation/auth/`.
