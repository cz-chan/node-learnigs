# 09.2 - Relation & Seed

## Requisitos

- Node.js 22+ (usa `node --watch` sobre `.ts` directamente, sin transpilar)
- pnpm
- Docker (para levantar MongoDB)

## Instalación

```bash
pnpm install
```

## Variables de entorno

Copia `.env.template` a `.env` y completa los valores:

```bash
cp .env.template .env
```

| Variable            | Descripción                                                    |
| ------------------- | ---------------------------------------------------------------- |
| `PORT`              | Puerto del servidor                                               |
| `PUBLIC_PATH`       | Carpeta pública estática                                          |
| `MONGO_URL`         | URL de conexión a MongoDB (ver `docker-compose.yml`)              |
| `MONGO_DB_NAME`     | Nombre de la base de datos                                        |
| `BCRYPT_PEPPER`     | Pepper usado junto al salt de bcrypt                               |
| `JWT_SEED`          | Semilla para firmar JWT (`openssl rand -hex 32` para dev)          |
| `MAILER_SERVICE`    | Servicio de [nodemailer](https://nodemailer.com/)                  |
| `MARILER_EMAIL`     | Email remitente                                                   |
| `MAILER_SECRET_KEY` | Contraseña/clave de aplicación del correo                          |

El usuario y contraseña de Mongo definidos en `docker-compose.yml` (`mongo-user-relation` / `123456`) deben coincidir con los que uses en `MONGO_URL`.

## Levantar la base de datos

```bash
docker compose up -d
```

## Poblar la base de datos (seed)

Borra usuarios, categorías y productos existentes y crea datos de prueba:

```bash
pnpm seed:db
```

## Desarrollo

```bash
pnpm dev
```

Levanta MongoDB con Docker (si no está arriba), arranca el servidor con `node --watch` y detiene el contenedor al salir.

## Build / producción

```bash
pnpm build
pnpm start
```
