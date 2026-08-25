#

## Aclaración

No es que el servidor cambie según cuánto se actualice la pantalla. La diferencia real es qué devuelve:

- **Web server** (tradicional): responde con **HTML completo**. Cada petición → nueva página → recarga total.
- **REST server** (API): responde solo con **datos** (normalmente JSON), nunca HTML. El frontend (JS, con `fetch`/AJAX) recibe esos datos y decide actualizar solo el pedazo de UI que corresponde, sin recargar la página.

Es decir: el servidor REST no sabe nada de "recargar poco o mucho" — simplemente no manda vistas, manda datos. Quien controla si se actualiza toda la pantalla o solo una parte es el código del cliente (JS), no el servidor.

## Instalaciones

- [Express](https://expressjs.com/) pero otras librerías más modernas y con las mismas funcionalidades (aunque menos comunidad y plugins) es [Fastify](https://fastify.dev/)

- [Railway](https://railway.com/) para hacer el despliegue por ejemplo
