# continuación del 08-RESTweb

esta es una continuación que añade las funcioanlidades de RESTfull donde puede ser tanto una api como una web pero he decidido separarlas para tener un mejor control de qués es y como se hace cada una de las partes (aunque esta contendrá a la anterior)

## dev

1. Clonar y compltar las .env.template y renombrarlo a .env
2. Levantar la DB en docker con `docker compose up -d` (asegúrate de que no tienen ya corriendo otra imagen en ese mismo puerto que le has dado en el docker-compose.yml)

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
