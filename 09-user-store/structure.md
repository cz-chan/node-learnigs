# Estructura del proyecto

Arquitectura por **capas** (estilo Clean Architecture simplificada). La regla que lo explica todo:

> Las dependencias apuntan hacia dentro. `presentation` conoce a `domain`, `domain` no conoce a nadie.

```
src/
├── app.ts              punto de entrada
├── config/             cosas transversales (env, regex, adapters)
├── data/               todo lo que toca la base de datos
├── domain/             el núcleo: reglas, contratos, tipos propios
└── presentation/       la capa HTTP: express, rutas, controllers, services
```

Fuera de `src/`: `docs/` (apuntes largos, ej. `clases-this-y-arrow.md`), `public/` (estático que sirve express), `docker-compose.yml` (Mongo local), `.env` / `.env.template`.

---

## Por qué NO hay `infrastructure/` (ni `repositories/`, ni `use-cases/`)

Es **a propósito**. La Clean Architecture "de manual" separaría:

```
domain/repositories/auth.repository.ts     ← interfaz abstracta
domain/datasources/auth.datasource.ts      ← interfaz abstracta
domain/use-cases/register-user.ts          ← un caso de uso por fichero
infrastructure/datasources/mongo.datasource.ts   ← implementación
infrastructure/repositories/auth.repository.impl.ts
```

Aquí eso está colapsado: el `AuthService` habla directamente con `UserModel` (Mongoose) y agrupa los casos de uso como métodos. Es la misma idea de Clean Code pero **menos estricta**:

| Se mantiene                                                      | Se sacrifica                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------ |
| dependencias hacia dentro                                        | inversión de dependencias total (el service conoce Mongoose) |
| `domain` sin express ni mongoose                                 | poder cambiar de DB tocando un solo fichero                  |
| DTO / Entity / CustomError propios                               | un caso de uso por fichero                                   |
| inyección por constructor de lo que es configurable (jwt, email) | repositorio abstracto mockeable                              |

El coste real: para testear `AuthService` hace falta mockear Mongoose, no basta con inyectar un repositorio falso. Se asume porque el proyecto tiene un solo dominio (`auth`) y la abstracción extra sería más ceremonia que beneficio. Si mañana entran varios dominios o una segunda fuente de datos, el paso natural es extraer `domain/repositories/` + `infrastructure/`.

---

## `src/app.ts` — arranque

Único sitio que "sabe" el orden de encendido:

1. `MongoDatabase.connect(...)` — si la DB falla, no levantamos servidor.
2. `new Server({ port, public_path, routes })` — inyecta la config y las rutas.
3. `server.start()`.

El IIFE `(async () => { main() })()` es herencia del curso; con `"type": "module"` y top-level await podrías llamar `await main()` directo.

---

## `src/config/` — configuración y adapters

Cosas que usa cualquier capa y que no son negocio.

### `envs.ts`

Valida las variables de entorno **al importar el módulo**. Si falta una, el proceso revienta al arrancar, no en mitad de una request. Carga el `.env` con `loadEnvFile` de `node:process` (nativo, sin `dotenv`).

- `getString` — existe y no está vacía.
- `getNumber` — convertible a número.
- `getPort` — entero 0–65535.
- `getEmail` / `getPassword` — validaciones específicas (`getPassword` exige ≥16 chars).
- `envs` — objeto `as const` con el resultado:
  `PORT`, `PUBLIC_PATH`, `MONGO_URL`, `MONGO_DB_NAME`, `BCRYPT_PEPPER`, `JWT_SEED`,
  `MAILER_SERVICE`, `MARILER_EMAIL`, `MAILER_SECRET_KEY`.
  **Nadie más lee `process.env`.**

Por qué: si mañana cambias `.env` por Vault o AWS Secrets, tocas un fichero.

> Nota: `MARILER_EMAIL` tiene un typo heredado; está igual en `.env` y en `auth/routes.ts`, así que funciona. Renombrar = tocar los tres sitios.

### `regex.ts`

Las expresiones regulares compartidas (email, password). Están aquí y no dentro de cada DTO para que las dos validaciones (register y login) usen exactamente la misma regla.

### `bcrypt/bcrypt.adapter.ts`

**Patrón Adapter**: envuelve `bcryptjs` en una clase propia.

- `peppered()` (privado) — HMAC-SHA256 con `BCRYPT_PEPPER` antes de hashear. Dos motivos: bcrypt trunca a 72 bytes y el HMAC deja siempre 44; y sin el secreto de entorno el hash no se puede reproducir aunque te roben la DB.
- `hash()` / `compare()` — la API que consume el resto del código.

Por qué adapter: el service llama a `BcryptAdapter.hash()`, no a `bcryptjs`. Cambiar a argon2 = tocar este fichero y ninguno más. Estático porque no tiene estado ni necesita inyección.

### `jwt/jwt.adapter.ts`

Envuelve `jsonwebtoken`. **Aquí sí hay instancia**, al contrario que en bcrypt:

- `constructor(seed: string)` — la semilla se **inyecta**, no se lee de `envs` dentro del adapter. Así el fichero no tiene dependencias ocultas y se puede instanciar con otra seed en tests.
- `generateToken(payload, duration = "2h")` — promesa que resuelve el token o `null` si `jwt.sign` falla. **No lanza**: quien llame tiene que comprobar `if (!token)`.
- `validateToken<T>(token, validate)` — verifica firma y caducidad y resuelve `null` en cualquier caso malo (`err`, `!decoded`, `decoded` string). Si el token es válido, delega la **forma** del payload en el callback `validate(payload) => T | null`, que devuelve el genérico `T` o `null` si el payload viene con la forma equivocada.

  Por qué el callback: el adapter no sabe qué lleva cada token del negocio. `T` no es `any`: es el hueco que rellena quien llama, y quien llama es el único que sabe qué campos espera (ej. `{ email }`).

Dos detalles: el payload va **firmado pero no cifrado** (solo ids, nunca datos sensibles), y la vida corta (~2h) limita el daño si el token se filtra. Si la seed se ve comprometida hay que cambiarla sí o sí.

---

## `src/data/` — persistencia

### `mongodb/init.mongodb.ts`

`MongoDatabase.connect()`. Estático porque no hay nada que inyectar. Recibe `{ mongoUrl, dbName }` en vez de leer `envs` él mismo → así es testeable y se puede apuntar a otra DB.

### `mongodb/models/user.model.ts`

El schema de Mongoose. Define la forma en **la base de datos**, no la que ve el cliente.

Campos: `name`, `email`, `emailValidated` (default `false`), `password` (hash), `avatar`, `role` (array, default `["USER_ROLE"]`, enum).

`name`, `email` y `password` son `required` con mensaje propio. `email` todavía no es `unique` a nivel de schema: la unicidad la garantiza el service con un `findOne` previo (dos registros simultáneos podrían colarse).

---

## `src/domain/` — el núcleo

No importa express ni mongoose. Es la parte que sobrevive si cambias de framework o de DB.

### `dtos/` — lo que ENTRA

Un DTO por endpoint que reciba datos. Patrón:

- Constructor `private` → nadie puede construir un DTO en estado inválido.
- `static create()` / `hasMatch()` → valida y devuelve la tupla `[error?, dto?]`.
- **No lanzan** `CustomError`: devuelven el error para que el controller decida el status.

`register-user.dto.ts` → `name`, `email`, `password`.
`login-user.dto.ts` → `email`, `password`.

Reciben `Record<string, unknown>` y no `{[key: string]: any}`: con `unknown` TypeScript te obliga a comprobar el tipo antes de usarlo, que es justo el trabajo del DTO.

### `entities/user.entity.ts` — lo que SALE

Objeto de usuario propio, desacoplado del documento de Mongoose.

- `fromObj(object)` — construye la entidad desde el documento de la DB. Normaliza `_id`/`id` y valida que estén todos los campos. Aquí **sí** lanza `CustomError` (a diferencia del DTO): un documento roto en DB es un fallo del servidor, no del cliente.
- `toPublic()` — la forma exacta del JSON que ve el cliente, sin `password`.

`toPublic()` es **allowlist** (enumeras lo que sale) en vez del `{password, ...rest}` que es **denylist** (enumeras lo que no sale). Si mañana añades `resetToken`, con denylist se filtra solo; con allowlist simplemente no aparece y lo ves al primer vistazo.

Todas las propiedades `readonly`: una entidad no se muta.

### `errors/custom.error.ts`

`CustomError extends Error` + `statusCode`. Constructor privado, se crea con factories: `badRequest` (400), `unauthorized` (401), `forbidden` (403), `notFound` (404), `internalServer` (500).

Por qué: el service sabe **por qué** algo falló (email duplicado), pero no debería importar express para responder. Lanza un `CustomError` y el controller lo traduce a HTTP. Es el pegamento entre capas sin acoplarlas.

---

## `src/presentation/` — la capa HTTP

### `server.ts`

Envuelve express. Recibe `{ port, routes, public_path }` — no lee `envs`, se lo dan. Registra middlewares (`json`, `urlencoded`), carpeta estática, las rutas, y el catch-all `/{*splat}` que devuelve `index.html` (SPA fallback). `close()` para poder apagarlo en tests.

### `routes.ts`

Router raíz. Monta cada módulo bajo su prefijo: `/api/auth/` → `AuthRoutes`. Un módulo nuevo = una línea aquí.

### `auth/routes.ts`

Router del módulo + **composition root** del mismo. Es el único sitio del módulo que importa `envs`, y monta la cadena de inyección de arriba abajo:

```
envs.JWT_SEED    → new JWTGenerator(seed)     ┐
envs.MAILER_*    → new EmailService(...)      ┴→ new AuthService(jwt, emailService)
                                                 → new AuthController(service)
```

La regla: la configuración entra por la capa más externa y baja por constructor. Ni el service ni los adapters leen `envs`, así que ninguno tiene dependencias ocultas y todos son mockeables.

Ojo con `EmailService`: sus tres parámetros son `string` posicionales, así que el orden de la llamada **tiene que** coincidir con el de la firma (service, email, secret). Un objeto `{ service, email, secretKey }` lo haría a prueba de errores.

```
POST /api/auth/login
POST /api/auth/register
GET  /api/auth/validate-email/:token
```

### `auth/controller.ts`

Solo HTTP. El patrón de cada handler es siempre el mismo:

```
DTO.validar(req.body)  →  si falla: 400 y return
try   → service.metodo(dto) → resp.json(resultado)
catch → handleError(error, resp)
```

- `authService` inyectado por constructor → testeable con un mock.
- `handleError` privado → único punto donde una excepción se convierte en respuesta: `CustomError` usa su `statusCode`, cualquier otra cosa es 500 genérico (nunca se filtra el mensaje interno al cliente).
- Métodos como **arrow properties** y no métodos normales: en `routes.ts` se pasan sueltos (`router.post('/login', controller.loginUser)`); la arrow captura el `this` al construirse, un método normal lo perdería y `this.authService` sería `undefined`.
- `validateEmail` no usa DTO: la entrada es un único `req.params.token`. El `if (typeof token !== "string")` es solo para TypeScript, porque express ya devuelve 404 si el segmento no viene.

El controller **no** toca Mongo, no encripta, no aplica reglas de negocio y no crea `CustomError` (salvo esa guarda de tipo).

### `services/auth.service.ts`

La lógica de negocio: consulta la DB, hashea, firma tokens, manda emails y lanza `CustomError` cuando una regla no se cumple. Recibe `JWTGenerator` y `EmailService` por constructor.

`registerUser(dto)`

1. `findOne({email})` → si existe: `badRequest("Email already exist!")`.
2. Crea el `UserModel`, hashea la password con `BcryptAdapter.hash()` y **guarda después de hashear**.
3. `sendEmailValidationLink(email)` → email de confirmación.
4. Devuelve `UserEntity.fromObj(user).toPublic()`. Pendiente: devolver también token de sesión.

`loginUser(dto)`

1. `findOne({email})` → si no existe: `badRequest` con mensaje genérico.
2. `BcryptAdapter.compare()` → si no casa: el **mismo** mensaje genérico. No se distingue "email no existe" de "password mala" para no dar pistas de qué cuentas hay registradas.
3. `jwt.generateToken({id})`; como el adapter resuelve `null` en vez de lanzar, hay `if (!token) throw CustomError.internalServer(...)`.
4. Devuelve `{ user, token }`.

`sendEmailValidationLink(email)` — **privado**

1. Firma un token con `{ email }` como payload.
2. Construye el link `http://localhost:3000/api/auth/validate-email/<token>` y el HTML.
3. `emailService.sendEmail(...)` → si devuelve `false`, `internalServer`.

El link está hardcodeado a `localhost:3000`; lo natural es que salga de una env (`WEBSERVICE_URL`) para que funcione en producción.

`validateEmail(token)`

1. `jwt.validateToken(token, p => typeof p.email === "string" ? { email: p.email } : null)` → aquí es donde se rellena el genérico del adapter.
2. `null` → `unauthorized("Invalid token!")` (token caducado o firma mala: culpa del cliente).
3. Sin `email` en el payload → `internalServer` (culpa nuestra al firmarlo).
4. `findOne({email})` → si no está, `internalServer` (el usuario existía al firmar y ya no).
5. `user.emailValidated = true` + `save()`.

Reparto de culpas: 401 cuando el token es malo, 500 cuando el estado del servidor no cuadra.

En Clean Architecture pura `registerUser`, `loginUser` y `validateEmail` serían **casos de uso**, uno por fichero, dependiendo de un repositorio abstracto (ver la sección de arriba sobre por qué no hay `infrastructure/`).

### `services/email.service.ts`

Adapter de `nodemailer` con forma de service. Recibe `mailerService`, `mailerEmail`, `mailerSecretKey` por constructor (otra vez: **sin dependencias ocultas**, no lee `envs`) y crea el `Transporter` una sola vez al construirse.

- `SendEmailOpt` — `{ to, from?, subject, htmlBody, attachments? }`.
- `sendEmail(options): Promise<boolean>` — **no lanza**: devuelve `true`/`false` y loguea el error. Quien llama decide (`AuthService` convierte el `false` en `CustomError.internalServer`). Misma filosofía que `generateToken` devolviendo `null`.
- `attachments` se declara opcional (no `| null`) porque el default de parámetro solo cubre `undefined`; `null` pasaría de largo. El `?? []` del `sendMail` es el cinturón de seguridad.

Nota: vive en `presentation/services/` aunque conceptualmente es infraestructura pura (igual que los adapters de `config/`). Es la consecuencia directa de no tener carpeta `infrastructure/`.

---

## El flujo completo de una request

```
POST /api/auth/register
      ↓
server.ts        middlewares (json) → routes
      ↓
routes.ts        /api/auth → AuthRoutes
      ↓
auth/routes.ts   POST /register → controller.registerUser
      ↓
controller       RegisterUserDTO.create(req.body)   ← validación de forma
      ↓                    ↓ si falla → 400
service          reglas de negocio + Mongo + bcrypt + email de validación
      ↓                    ↓ si falla → throw CustomError
      ↓          UserEntity.fromObj(doc).toPublic() ← forma de salida
      ↓
controller       resp.json(user)  |  handleError(error) → status correcto
```

`POST /login` es igual salvo el final: el service compara el hash y firma el JWT, así que el controller responde `{ user, token }` en vez de solo el usuario.

Y el ciclo de validación de email cierra el círculo:

```
register → sendEmailValidationLink → jwt.generateToken({email}) → nodemailer
                                                                      ↓
                                             el usuario hace click en el link
                                                                      ↓
GET /api/auth/validate-email/:token → validateEmail → jwt.validateToken
                                                                      ↓
                                              user.emailValidated = true
```

---

## Por qué esta estructura

| Decisión                                                            | Beneficio                                                                    |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `domain` sin dependencias externas                                  | cambias express o mongoose sin tocar las reglas                              |
| DTO ≠ Entity                                                        | separa lo que aceptas de lo que expones                                      |
| DTO devuelve error, Entity lo lanza                                 | entrada mala = culpa del cliente; DB rota = culpa del servidor               |
| Inyección por constructor                                           | mockeable en tests, sin `new` escondidos                                     |
| Adapters en `config/`                                               | librerías de terceros aisladas en un punto                                   |
| `envs` valida al importar                                           | fallas al arrancar, no en producción a las 3am                               |
| `CustomError` con `statusCode`                                      | el service no importa express y aun así controla el status                   |
| seed del JWT y credenciales del mailer inyectadas desde `routes.ts` | adapters y services sin dependencias ocultas y testeables                    |
| adapters que devuelven `null`/`false` en vez de lanzar              | el que llama decide el status HTTP, el adapter no opina de negocio           |
| sin `infrastructure/` ni repositorios                               | menos ceremonia para un solo dominio; se paga con tests que mockean Mongoose |

---

## Añadir un módulo nuevo (ej. `products`)

1. `src/data/mongodb/models/product.model.ts` — schema.
2. `src/domain/entities/product.entity.ts` — entidad + `toPublic()`.
3. `src/domain/dtos/products/create-product.dto.ts` — un DTO por endpoint con entrada.
4. `src/presentation/services/product.service.ts` — lógica, lanza `CustomError`.
5. `src/presentation/products/controller.ts` — handlers como arrow properties.
6. `src/presentation/products/routes.ts` — router + inyección del service.
7. Una línea en `src/presentation/routes.ts`.
