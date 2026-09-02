# 09.1 - Middlewares, protección de rutas y paginación

API REST con **Express 5 + TypeScript + MongoDB (Mongoose)**, siguiendo Clean Architecture.

Punto de partida: el proyecto 09 (auth con JWT y validación de email). Aquí se añaden **middlewares**,
**protección de rutas** y **paginación**, sobre dos nuevos modelos: `Category` y `Product`.

## Stack

- Express 5 · TypeScript (ejecución nativa con `node --watch src/app.ts`, sin transpilar en dev)
- Mongoose 9 (MongoDB 8.2 vía Docker)
- `jsonwebtoken` (JWT) · `bcryptjs` (hash + pepper) · `nodemailer` (validación de email)

## Instalación

1. Copiar `.env.template` a `.env` y rellenar las variables.
2. `pnpm install`
3. `pnpm dev` — levanta el contenedor de Mongo (`docker compose up -d --wait`), arranca el server
   en modo watch y **para el contenedor al salir**.

Otros scripts: `pnpm build` (tsc a `./dist`) y `pnpm start` (build + `node dist/app.js`).

### Variables de entorno

| Variable                                                 | Descripción                                               |
| -------------------------------------------------------- | --------------------------------------------------------- |
| `PORT`                                                   | Puerto del servidor (ej. `3000`)                          |
| `PUBLIC_PATH`                                            | Carpeta de estáticos (ej. `public`)                       |
| `MONGO_URL`                                              | Cadena de conexión (usuario/pass en `docker-compose.yml`) |
| `MONGO_DB_NAME`                                          | Nombre de la base de datos                                |
| `BCRYPT_PEPPER`                                          | Pepper para el hash de contraseñas                        |
| `JWT_SEED`                                               | Secreto de firma del JWT — `openssl rand -hex 32`         |
| `MAILER_SERVICE` / `MARILER_EMAIL` / `MAILER_SECRET_KEY` | Config de nodemailer (Gmail: contraseña de aplicación)    |

## Estructura

```
src/
├── config/          adapters (bcrypt, jwt), envs y regex
├── data/mongodb/    conexión y modelos: user, category, product
├── domain/          dtos (auth, category, shared/pagination), entities,
│                    interfaces (paginated-response) y errores personalizados
└── presentation/
    ├── auth/        routes + controller
    ├── category/    routes + controller
    ├── middlewares/ auth.middleware (valida el JWT y deja el user en res.locals)
    ├── services/    lógica de negocio (auth, category, email)
    └── server.ts    Express, middlewares globales y estáticos
```

Cada capa tiene su propio `readme.md` con notas del curso.

**Convención:** `routes.ts` define _qué_ endpoints existen; `controller.ts` gestiona la request/response;
`services/*.ts` contiene la lógica real. Las dependencias se instancian en `routes.ts` y se inyectan
por constructor.

## Middleware de autenticación

`AuthMiddleware.validateJWT` es un método estático (no necesita DI) que se coloca entre la ruta y el
controller:

1. Lee el header `Authorization` y exige el esquema `Bearer <JWT>`.
2. Valida el token con `JWTGenerator` y busca el usuario por el `id` del payload.
3. Guarda el usuario en **`res.locals.user`** como `UserEntity`.

`req.body.user = ...` está deprecado en Express 5 (y en un GET `req.body` es `undefined`, así que
petaba con un 500). `res.locals` se crea nuevo en cada request y muere con la respuesta — al contrario
que `app.locals`, que viviría toda la app y filtraría la sesión entre usuarios.

Para tiparlo se exporta `type AuthLocals = { user: UserEntity }` y en el controller se firma
`resp: Response<any, AuthLocals>`.

## Paginación

- `PaginationDTO.create(page, limit)` valida que sean números y mayores que 0. Defaults: `page=1`, `limit=10`.
- El controller lee los query params (`+page`, `+limit`, porque llegan como string).
- El service hace `countDocuments()` y `find().skip((page - 1) * limit).limit(limit)` en un
  `Promise.all` para que no sean bloqueantes entre sí.
- Errores: `404` si no hay categorías, `400` si la página pedida supera `Math.ceil(total / limit)`.
- La respuesta sigue la interfaz genérica `PaginatedResponse<T>`:

```json
{
	"page": 1,
	"limit": 10,
	"total": 23,
	"prev": null,
	"next": "/api/categories?page=2&limit=10",
	"data": [{ "id": "...", "name": "...", "available": true }]
}
```

## Endpoints

### Auth — `/api/auth`

| Método | Ruta                     | Descripción                                        |
| ------ | ------------------------ | -------------------------------------------------- |
| POST   | `/register`              | Registro de usuario                                |
| POST   | `/login`                 | Inicio de sesión, devuelve JWT                     |
| GET    | `/validate-email/:token` | Valida el email desde el enlace enviado por correo |

### Categorías — `/api/categories`

Ambas rutas están protegidas por `AuthMiddleware.validateJWT` (header `Authorization: Bearer <JWT>`).

| Método | Ruta                | Descripción                                                            |
| ------ | ------------------- | ---------------------------------------------------------------------- |
| GET    | `/?page=1&limit=10` | Listado paginado con metadatos `total` / `prev` / `next`               |
| POST   | `/`                 | Crea una categoría (`name`, `available`) asociada al usuario del token |

## Pendiente

- [ ] CRUD completo de categorías (update / delete)
- [ ] CRUD de productos (modelo `Product` ya creado, sin routes/controller/service)

Esto se hará en el 09.2-relation-seed (o al menos la segúnda parte de los Products)
