# botón de like para c12z.io - desing doc

- **autor:** chema
- **fecha:** 07/10/2026
- **ultima actualización:** 27/10/2026

## contexto y problema que resuelve

c12z.io es un proyecto propio donde voy escribiendo sobre lo que me interesa y me dedico y me gustaría saber qué contenido suele gustar más no solo viendo las analíticas sobre cuáles son las páginas que más tráfico tienen. Para ello he pensado en construir un botón "like" dentro de cada una de las páginas.

Además me permite aprender a cómo conectar un proyecto de astro (estático) con una base de datos y un endpoint para dicha funcionalidad y poder sacarlo a producción y que no sea una sección más del curso de node.

## objetivos y no objetivos

cada uno de los botones, corazones, será ajeno al resto y solo dependerá de la página donde se encuentre. el lector podrá ver desde fuera del contenido, en las páginas main que los contienen, la cantidad de likes como dato pero solo podrá dar o quitar el like (un toggle, no dislike) cuando esté dentro del contenido concreto manteniendo la persistencia a lo largo del tiempo y solo pudiendo dar un like por lector por página.

el botón mantendrá el diseño minimalista de c12z.io mostrando únicamente el corazón y la cantidad de likes.

como objetivos personales relacionados al contenido, intento saber qué contenido gusta más además de las analíticas de tráfico. los objetivos en lo que a aprendizaje se refiere, busco entender cómo conectar un proyecto estático con un endpoint, manejar persistencia sin login llevándolo a producción y que no se quede como una carpeta más de práctica en el curso de node.

queda fuera de esta versión cualquier tipo de login o recogida de email: añadiría complejidad y fricción a un lector que no gana nada dándome su correo. tampoco pretendo que los likes decidan sobre qué escribo ya que con el contenido y la cadencia actuales no serían representativos.

## diseño

### recorrido de un like

este diagrama muestra cómo viaja el dar un like (petición PUT) entre las distintas piezas. al ser la página estática, solo las peticiones a `/api/likes/*` ejecutan código. la función se ejecuta en vercel (donde está alojado el proyecto) y hace consultas a neon (la base de datos donde está la tabla de likes): primero guarda el like y después cuenta el total actualizado, que devuelve al navegador. cloudflare se usará delante de todo para filtrar posibles abusos (rate limits).

```mermaid
sequenceDiagram
  participant B as Navegador
  participant CF as Cloudflare
  participant V as Vercel (endpoint)
  participant N as Neon
  B->>CF: PUT /api/likes/:path (Cookie)
  CF->>V: HTTPS (sin caché)
  V->>N: INSERT ... ON CONFLICT
  N-->>V: ok
  V->>N: SELECT count(*)
  N-->>V: count
  V-->>CF: 201/200 {count, liked} no-store
  CF-->>B: 201/200
```

### identificación del visitante

las opciones para identificar a un lector sin login son cookies o local storage.

descarto local storage para identificar al lector porque el servidor no lo recibe por sí solo: tendría que leerlo con javascript y enviarlo a mano en cada petición. además, cualquier script inyectado en la página podría leerlo y robar el identificador. la db es mi única fuente de verdad: el servidor dice si el lector ya dio like al cargar la página.

local storage sí se usa, pero solo como caché visual del botón (ver "estados del botón"): guarda el último `liked` y `count` que vio el lector en cada contenido, para pintarlos mientras llega el GET. no decide nada ni se envía al servidor: cuando responde el GET, su valor pisa el de la caché. que un script pueda leerlo no importa, porque `count` es público y `liked` no identifica al lector.

en mi caso, es más útil una cookie porque es el servidor el que necesita reconocer al lector en cada petición. el servidor la creará con un uuid solo cuando el lector dé like (haga un PUT), nunca antes: si no existe esa interacción, no tiene sentido identificarle.

la cookie será _httpOnly_, lo que significa que el javascript de la página no puede leerla ni modificarla: solo la ven el navegador, que la envía sola en cada petición, y el servidor. así, aunque alguien consiguiera inyectar código en la página, no podría robar el identificador del lector.

cuando un usuario borra el like (petición delete) borrará la fila en la db pero no la cookie ya que quiero identificar al usuario si vuelve a dar like en otro momento o en otro contenido.

con cookies lo que estoy aceptando perder es que si caduca, la pierde o borra, se añada una nueva fila a la db y haya un "duplicado". es posible que se dé pero al ser un blog y muy rara vez un usuario va a releer el contenido, acepto perder esa fidelidad con los likes.

la cookie dura 6 meses (`Max-Age=15552000`, 180 días): es el menor tiempo guardando un identificador, y el coste (un lector que vuelve tras 6 meses crea un "duplicado") ya lo acepto arriba.

### modelo de datos

al no existir en este momento ningún login para el usuario, no tendría sentido tener una tabla de visitantes: solo guardaría el uuid de la cookie, una tabla con una única columna.

algo similar pasaría si crease la tabla de contenidos. aunque sería útil para identificar qué contenido existe me llevaría a tener más inconvenientes porque los posts ya viven en astro y me obligaría a sincronizar el contenido que subo con esta tabla.

por lo que para esta feature, tiene sentido una única tabla: likes, con las columnas path, visitor_id y liked_at, y una primary key compuesta:

| columna     | tipo y restricción                 | ejemplo                 |
| :---------- | :--------------------------------- | :---------------------- |
| path        | text NOT NULL                      | biblioteca/the-mom-test |
| visitor_id  | uuid NOT NULL                      | 1234-4567...            |
| liked_at    | timestamptz NOT NULL DEFAULT now() | 09083000                |
| PRIMARY KEY | (path, visitor_id)                 | aaa-123                 |

la PK estaría compuesta por la combinación de `path` y `visitor_id`, lo que asegura un único like por lector y post. además, el path va primero porque la consulta más frecuente es contar los likes de un path, y así el índice de la PK sirve para esa consulta.

cada like es una fila y el total se obtiene contando las filas de un path, en lugar de guardar una columna contador que sume y reste. así la única fuente de verdad son las propias filas y no hay dos datos que se puedan desincronizar.

sin existir una tabla de posts, la db no sabe qué paths existen y aceptaría likes a un path inventado. esa validación la hace el endpoint: como vive en el mismo proyecto de astro que los contenidos, puede leer las colecciones con `getCollection()` y comprobar si el path corresponde a un contenido real. como las colecciones están en inglés y las rutas en español (`books` → `biblioteca`), el path se construye a partir de un mapa colección → sección, con la misma función que usan las páginas para generar sus urls. así el path del like y el enlace del contenido no pueden desincronizarse.

la columna `path` guarda la ruta completa del contenido (sin dominio, sin barra inicial ni final), no solo su último segmento. si guardase solo el slug (`the-mom-test`), el libro `biblioteca/the-mom-test` y una hipotética nota `notas/the-mom-test` serían el mismo contenido para la db: compartirían contador y, si un lector diera like a ambos, el segundo se ignoraría en silencio por el `ON CONFLICT`, sin ningún error. usando la ruta completa el identificador es único, ya que no puede haber dos contenidos en la misma ruta.

los paths se guardan decodificados y normalizados en NFC, por ejemplo behavior/diseño. los contenidos pueden tener ñ (no tildes) en su ruta; el navegador los envía codificados (dise%C3%B1o) y la misma letra puede representarse de dos formas en unicode. todos los endpoints aplican la misma transformación antes de consultar la db, para que un mismo contenido tenga siempre el mismo path.

### API

con lo decidido, la API tendría 5 endpoints:

|     | método | ruta                          | para qué                           |
| :-- | :----- | :---------------------------- | :--------------------------------- |
| 1   | GET    | /api/likes/:path              | estado de un contenido             |
| 2   | GET    | /api/likes?paths=a,b,f        | totales de varios posts en la home |
| 3   | GET    | /api/likes?section=biblioteca | totales de una sección concreta    |
| 4   | PUT    | /api/likes/:path              | dar like                           |
| 5   | DELETE | /api/likes/:path              | quitar like                        |

#### 1. GET /api/likes/:path

devuelve el total de likes de un contenido y si el lector actual le ha dado like. el navegador lo pide cada vez que un lector abre un contenido.

**petición**

el path va en la ruta y la cookie la envía el navegador sola, si existe.

```http
GET /api/likes/biblioteca/the-mom-test
Cookie: visitor=abcd-1234-...
```

la cookie aparecerá si el lector ha dado like a algún contenido.

**respuesta (200)**

```json
{
	"count": 32,
	"liked": false
}
```

- `count`: número de filas con ese path en la tabla likes.
- `liked`: si existe una fila con ese path y el visitor_id de la cookie. sin cookie, siempre es `false`: un lector sin cookie nunca ha dado like.

este endpoint no crea la cookie; solo la lee.

**errores**

- 400 si el path no tiene un formato válido o tiene caracteres especiales pero se acepta la ñ.
- 404 si el path no corresponde a ningún contenido.
- 500 si la base de datos no responde.

si esta petición falla, el corazón se muestra vacío (outline) y sin contador, pero se puede pulsar igualmente. no se muestra ningún error.

#### 2. GET /api/likes?paths=a,b,f

devuelve el total de likes de varios contenidos en una sola petición. lo usa la home, que muestra los últimos contenidos de cada sección. en esta página no se permite dar like.

**petición**

los paths van en el query string, separados por comas. no necesita cookie: en los listados solo se muestra el total, no si el lector ha dado like.

```http
GET /api/likes?paths=biblioteca/the-mom-test,notas/como-aprender-programacion
```

se admiten como máximo 50 paths por petición (la home muestra como mucho 28), para que nadie pueda pedir miles de golpe. como la respuesta no depende de la cookie, es la misma para todos los lectores.

**respuesta (200)**

```json
{
	"biblioteca/the-mom-test": 12,
	"notas/como-aprender-programacion": 5,
	"biblioteca/the-cold-start-problem": 18,
	"biblioteca/la-sociedad-del-cansancio": 0
}
```

- cada clave es un path pedido y su valor, el total de likes.
- los contenidos sin likes aparecen con `0`. la consulta a la db no los devuelve (no tienen filas que agrupar), así que la datasource los rellena con los paths pedidos: el contrato promete un número por cada path.
- un path que no existe también devuelve `0`: no se comprueba si existe porque este endpoint solo lee, y un path inventado no tiene filas. a diferencia del PUT, no hay nada que proteger.

**errores**

- 400 si no se envía ningún path, si hay más de 50 o si alguno tiene un formato inválido. también 400 si llega cualquier otro parámetro en el query (incluido `section` y `paths` a la vez): solo se acepta lo que la api permite.
- 500 si la base de datos no responde.

si esta petición falla, los listados se muestran con el corazón relleno (filled) pero sin contador.

#### 3. GET /api/likes?section=biblioteca

devuelve el total de likes de todos los contenidos de una sección. lo usan las páginas de cada sección, que pueden mostrar más de 50 contenidos y no permiten dar like, solo ver el total.

**petición**

la sección va en el query string. no necesita cookie, por el mismo motivo que el endpoint de la home.

```http
GET /api/likes?section=biblioteca
GET /api/likes?section=behavior/sesgos
```

el servidor busca los paths que empiezan por la sección seguida de una barra (`biblioteca/`). la barra es necesaria para que `notas` no coincida con una hipotética sección `notas-rapidas`.

**secciones válidas**

por ahora son: biblioteca, notas, proyectos, behavior/sesgos, behavior/modelos-mentales, behavior/diseño. ensayos se añadirá cuando exista su colección.

la lista sale de un mapa que relaciona cada colección de astro con su sección (`books` → `biblioteca`, `biases` → `behavior/sesgos`…), ya que las colecciones están en inglés y las rutas en español. ese mismo mapa sirve para construir el path de cada contenido y validar el 404, así que añadir una sección es tocar un solo lugar. `behavior` no aparece porque no es una colección: solo agrupa otras secciones.

**respuesta (200)**

```json
{
	"biblioteca/the-mom-test": 12,
	"biblioteca/the-cold-start-problem": 18
}
```

- cada clave es un path de esa sección y su valor, el total de likes.
- solo aparecen los contenidos con al menos un like: la db no sabe qué contenidos existen. el frontend trata los que no aparecen como `0`.

al igual que el endpoint de la home, la respuesta es la misma para todos los lectores y se puede cachear (ver [cuestiones transversales](#cuestiones-transversales)).

**errores**

- 400 si no se envía la sección o no está en la lista de secciones válidas. también 400 si llega cualquier otro parámetro en el query (incluido `section` y `paths` a la vez): solo se acepta lo que la api permite.
- 500 si la base de datos no responde.

si esta petición falla, los contenidos se muestran con el corazón relleno (filled) pero sin contador.

#### 4. PUT /api/likes/:path

da like a un contenido en nombre del lector actual. si el lector no tiene cookie, el servidor la crea en este momento.

**petición**

igual que el GET de un contenido: el path va en la ruta y la cookie, si existe, la envía el navegador sola. no lleva body.

```http
PUT /api/likes/biblioteca/the-mom-test
Cookie: visitor=abcd-1234-...
```

**respuesta (201 o 200)**

```json
{
	"count": 33,
	"liked": true
}
```

la misma forma que el GET de un contenido, para que el frontend trate igual las dos respuestas. si el lector no tenía cookie, la respuesta incluye además:

```http
Set-Cookie: visitor=<uuid nuevo>; HttpOnly; Secure; SameSite=Lax; Path=/api/likes; Max-Age=15552000
```

- HttpOnly: el javascript de la página no puede leerla.
- Secure: solo viaja por https.
- SameSite=Lax: no se envía en peticiones que vienen de otras webs.
- Path=/api/likes: solo viaja a los endpoints de likes, no al pedir html o imágenes ni a otros endpoints de `/api` (mínimo privilegio: la cookie va solo donde se usa). si otro endpoint la necesitara, se amplía a propósito, sabiendo que las cookies con el path viejo habría que borrarlas.
- Max-Age: 6 meses (15552000 s = 180 días)

**idempotencia**

se usa PUT porque la operación es idempotente: "deja puesto el like de este lector en este contenido". la primera vez se crea la fila y se responde 201. si el lector ya había dado like, no se crea una fila nueva (ON CONFLICT DO NOTHING) y se devuelve el estado actual con 200, no un error. un PUT repetido (por un doble click o un reintento) da el mismo resultado: el lector tiene like.

**errores**

- 400 si el path no tiene un formato válido.
- 404 si el path no corresponde a ningún contenido.
- 500 si la base de datos no responde.

si esta petición falla, el corazón se queda como el lector lo dejó ([ver frontend](#frontend)).

#### 5. DELETE /api/likes/:path

quita el like del lector actual a un contenido. borra la fila, pero no la cookie: la cookie identifica al lector, no al like (ver [identificación del visitante](#identificación-del-visitante)).

**petición**

igual que el PUT: el path va en la ruta y la cookie la envía el navegador sola. no lleva body.

```http
DELETE /api/likes/biblioteca/the-mom-test
Cookie: visitor=abcd-1234-...
```

**respuesta (200)**

```json
{
	"count": 32,
	"liked": false
}
```

la misma forma que el GET y el PUT, para que el frontend trate igual las tres respuestas.

lo habitual en un DELETE es responder 204 (no content), sin body. aquí se responde 200 con body porque el frontend necesita el total actualizado después de quitar el like. con un 204 tendría que hacer un GET extra para saberlo.

**idempotencia**

DELETE también es idempotente: si el lector no tenía like en ese contenido, no se borra nada y se devuelve el estado actual con 200. el resultado es el mismo: el lector no tiene like.

si la petición llega sin cookie, el lector no puede tener ningún like, así que se devuelve el estado actual con `liked: false`. no se crea la cookie y el corazón aparece sin rellenar.

**errores**

- 400 si el path no tiene un formato válido.
- 404 si el path no corresponde a ningún contenido.
- 500 si la base de datos no responde.

si esta petición falla, el corazón se queda como el lector lo dejó (ver [frontend](#frontend)).

### frontend

#### componentes

se crean 3 componentes:

- `Heart.astro`

  componente compartido. es solo el icono (outline o filled)

- `LikeCount.astro`:

  es el que se muestra en la home y en las páginas main.

  no tiene interactividad ni lógica propia. simplemente muestra el count de cada uno de los contenidos y pinta el corazón (filled).

- `LikeButton.astro`

  se encuentra dentro de cada uno de los posts y es el más complejo ya que es el interactivo. es el botón que gestiona los click, debounce, GET/PUT/DELETE y el toggle

el like se separan en dos porque su comportamiento y su forma de obtener los datos son distintos y compartir `Heart` evita duplicar el diseño.

los componentes solo reciben el `path` como prop. `liked` y `count` no pueden ser props porque la web es estática: el html se genera en el build, cuando no hay lector ni cookie, y el total cambiaría sin volver a desplegar. por eso los pide el navegador a la api al abrir la página.

#### estados del botón

- **cargando:** mientras responde el GET, corazón vacío sin número. si el lector ya visitó ese contenido en este navegador, se pinta lo último que vio (`liked` y `count` desde local storage, clave `likes:<path>`) para que no parpadee. es solo visual: el botón no acepta clics hasta que responde el GET (muestra "cargando…"), y al responder el GET su valor pisa el de la caché. acepto que el número pueda saltar (p. ej. 32 → 34) si otros dieron like entretanto. si local storage no está disponible (modo privado, bloqueado) o el valor guardado no es válido, se comporta como sin caché.
- **sin like:** corazón vacío (outline) y el total.
- **con like:** corazón relleno (filled) y el total.
- **error al cargar:** corazón vacío, sin número pero pulsable.

#### interacción

al pulsar, el corazón y el contador cambian al momento, sin esperar al servidor
(actualización optimista).

las peticiones se agrupan con un debounce de 1s: cada click reinicia la espera. cuando el lector deja de pulsar, se compara el estado final con el último confirmado por el servidor. si es distinto, se envía un PUT o un DELETE. si es igual no se hace nada.

solo hay una petición de dar o quitar like en vuelo a la vez. el debounce no basta: si el lector pulsa mientras un PUT aún no ha respondido, el DELETE siguiente podría llegar antes a la db y dejarla con like mientras el lector ve el corazón vacío (http no garantiza el orden de llegada). por eso, si al acabar el debounce hay una petición sin responder, no se envía nada. cuando responde, su `liked` pasa a ser el último estado confirmado y se vuelve a comparar con el que ve el lector: si son distintos, se envía una sola petición con el estado final. si la petición falla, no se reintenta sola (ver el párrafo de errores): solo un nuevo click vuelve a comparar.

el PUT puede responder 201 o 200; el frontend trata como éxito cualquier respuesta 2xx (`res.ok`), no solo un código concreto.

si una petición de dar o quitar like falla, el corazón se queda como el lector lo dejó y no se muestra ningún error y su estado real se recupera al recargar la página. acepto que, en ese caso, el lector crea que su like se ha guardado cuando no es así, porque es poco frecuente y un mensaje de error en un botón de like empeora más la experiencia de lo que aporta.

#### otros detalles

- **feedback**: al dar like aparece un momento el texto "yuju!" y al quitarlo, "ouch!" (imagina a Homer Simpson). aparece al pulsar, no al responder el servidor, para ser coherente con la actualización optimista. dura 1/1.5s.

- **cerrar la página antes de enviar**: si el lector pulsa y cierra la pestaña antes de que pase el segundo del debounce, se envía lo pendiente al salir de la página (`pagehide` con `keepalive`). se envía aunque haya una petición en vuelo: al cerrar no se puede esperar su respuesta, así que en ese caso concreto acepto que puedan llegar desordenadas. si en ese momento no hay conexión, la petición falla y el like no se guarda: `keepalive` solo mantiene viva la petición al cerrar la página, no la entrega sin red.

- **listados**: los listados usan `LikeCount`: corazón relleno y el total, sin interacción. la página hace una única petición para todos sus contenidos (la home con `?paths=`, las secciones con `?section=`) y reparte los totales. en el caso de que haya contenidos que no aparecen en la respuesta tendrán 0 likes.

- **navegación con `ClientRouter`**: c12z usa `<ClientRouter />`, así que al seguir un enlace no se carga una página nueva: astro cambia el DOM y los `<script>` procesados (módulos) no se vuelven a ejecutar. por eso `LikeButton` y `LikeCount` no llaman a su carga al importarse, sino en `document.addEventListener("astro:page-load", …)`, que salta en la primera carga y tras cada navegación (también atrás/adelante dentro del sitio), y buscan sus elementos dentro de esa función (no a nivel de módulo, o apuntarían a los de la primera página).
  - al navegar no salta `pagehide` (la pestaña no se descarga), así que si el lector da like y sale antes del segundo del debounce, el GET de la página nueva sale antes que el PUT y muestra el total viejo (p. ej. 32 en vez de 33) hasta recargar. el like no se pierde: el timer del debounce sigue vivo al navegar y el PUT se envía igual. **por ahora lo acepto**, sabiendo que puede pasar: solo ocurre si se navega en menos de ~1 s tras dar o quitar like, solo afecta al número de la página de destino y se corrige al recargar (mismo criterio que el desorden aceptado en `pagehide`). posible arreglo en el futuro (ver "trabajo futuro").

- **volver atrás desde otra web (bfcache)**: si el lector sale a otra web y vuelve con atrás, el navegador puede restaurar la página desde memoria (back-forward cache) sin ejecutar ningún script ni lanzar `astro:page-load`, y se verían los datos de cuando se salió. opcional: escuchar `pageshow` y, si `event.persisted` es true, volver a pedir los datos (sin mirar `persisted` se duplicaría la petición en la carga normal). ni `is:inline` ni server islands lo resuelven: en la restauración no se ejecuta ningún script.

- **accesibilidad**: `LikeButton` es un `<button>`, así funciona con teclado y lectores de pantalla. lleva `aria-pressed` (true/false) para indicar si el like está puesto, y un texto oculto visualmente ("me gusta", clase `sr-only`) porque el icono solo no describe la acción. no `aria-label`: sustituiría todo el contenido del botón y el lector de pantalla no leería el número. `LikeCount` lleva el mismo texto oculto ("32 me gusta").

## alternativas consideradas

- cookies vs local storage

  como yo quiero guardar algo que viene desde el servidor, `visitor_id`, y me hace falta leerlo en el servidor, me es más útil y más sencillo hacerlo a traves de las cookies y con los headers HttpOnly ningún script debería poder leerla.

- PUT vs POST

  aunque POST es lo más habitual para dar likes, elegí PUT porque describe mejor lo que hace la operación. gracias a la PK (path, visitor_id) y al ON CONFLICT DO NOTHING, dar like una o diez veces deja la db en el mismo estado, es decir, la operación es idempotente.

  además, PUT y DELETE actúan sobre la misma url, /api/likes/:path, que representa "mi like en este contenido": uno lo pone y el otro lo quita. con POST lo normal sería POST /api/likes con el path en el body, y la API quedaría menos simétrica.

  no pierdo nada a cambio: PUT también puede devolver 201 cuando crea el like y 200 cuando ya existía.

- guardar solo el slug vs la ruta completa (sin el dominio)

  la ruta completa contempla todo lo que hay después del dominio (c12z.io) ya con el slug únicamente, podría llevar a conflictos con contenido duplicado al coger el último elemento de la url. para ese caso hipotético, para mi db sería lo mismo un path `biblioteca/abc` que `notas/abc`

- `?paths=` vs `?paths=` + `?section=`

  `?paths=` encaja para una lista corta y concreta de elementos, como la de la home: una colección de como mucho 28 contenidos de distintas secciones (4 por sección), lo que da una url relativamente pequeña y manejable.

  el problema viene si también lo hago de esta forma en las páginas de sección, que podrían llegar a superar los 100 contenidos. aquí la url crecería con cada uno (y añadiendo además lo que ocupa la ñ para su normalización, %C3%B1), superaría el límite de 50 paths y podría acercarse a los límites de longitud de url de cloudflare y vercel.

  por eso las secciones usan ?section=, que mantiene una url corta y fija sea cual sea su tamaño: el servidor busca por prefijo con una sola query. para no aceptar cualquier prefijo, el valor se valida contra las secciones del mapa colección → sección y, si no está, devuelve un 400. el inconveniente es mantener ese mapa, pero es el mismo que construye las urls de los contenidos, así que no puede desincronizarse.

- actualización optimista sin rollback vs pesimista vs optimista con rollback

  quiero que el lector tenga la mejor experiencia posible y siendo lo insignificante que puede llegar a ser un botón de like para cualquiera, no quiero tener que mostrarle al lector que algo ha fallado, que tenga que esperar a que se actualice la db o que el corazón cambie solo después de haber hecho clic. por estos motivos he elegido el optimista sin rollback. es muy raro que falle y, si lo hace, no se notará hasta que recargue la página. además, como agrupo los clics con un debounce para no saturar la db, un enfoque pesimista haría esperar al lector más de un segundo.

- express como servidor vs endpoint de astro

  los endpoints de astro viven en el mismo proyecto y el mismo dominio (c12z.io/api/...) y vercel los despliega como funciones serverless, por lo que no tengo que configurar nada. con express en otro dominio aparecería CORS y la cookie dejaría de ser del mismo sitio. para 5 endpoints no compensa un servidor entero que desplegar, mantener y pagar. a cambio, acepto los cold starts de las funciones y quedar atado a astro y vercel.

- identificadores internos vs normalizar la `ñ`

  la idea empezó siendo guardar los identificadores en inglés (`behavior/design`) para evitar problemas, pero puede haber slugs de contenidos que también lleven ñ, por ejemplo `notas/aprendizajes-sobre-el-sueño`. tendría que mantener un mapa de traducción para cada contenido, no solo para cada sección. usar el path real, decodificarlo y normalizarlo a NFC en una sola función me ahorra ese trabajo: una regla en lugar de un mapa.

## cuestiones transversales

- **seguridad**

  el riesgo principal es que alguien infle los likes y aunque el debounce no protege de esto porque vive en el frontend y un script se lo salta, la defensa real es una regla de rate limit en cloudflare (WAF) sobre /api/likes/*, por ip, de **20 peticiones cada 10 segundos, bloqueo de 10 segundos**, contando GET, PUT y DELETE juntos. no evita del todo el abuso, pero lo hace más lento, y para un botón de like, si todo va bien, es suficiente.

  ~~10 peticiones cada dos minutos en PUT/DELETE y 20 para GET~~ (plan inicial): no cabe en el plan free de cloudflare (2026-10-27), que solo permite 1 regla, ventana y bloqueo fijos de 10 s, contar por ip y filtrar solo por path (no por método). separar GET de PUT/DELETE o usar ventanas de minutos necesita business. ([límites por plan](https://developers.cloudflare.com/waf/rate-limiting-rules/))

  por qué 20: un lector rápido hace unas 5 peticiones en 10 s (home → `?paths=` 1, abrir un libro → GET 1, varios clics → 1 PUT/DELETE por el debounce, volver → 1, otro libro → 1). con una ip compartida (wifi de uni/oficina, CGNAT del móvil) pueden ser 3 lectores a la vez → 15. un falso positivo es caro: si se bloquea un PUT, `send` no reintenta y el like se pierde sin aviso, así que prefiero margen.

  riesgos aceptados con este límite:
  - una ventana de 10 s frena ráfagas, no un ritmo lento: un bot a 1 petición cada 3 s nunca se bloquea, y a 20/10 s una ip puede llegar a ~172.000 peticiones/día.
  - un PUT sin cookie crea un uuid nuevo y por tanto un like nuevo: un script sin cookies infla de 1 en 1. el rate limit solo lo ralentiza; si pasa, la defensa tendría que ir en la app (trabajo futuro).
  - el rate limit no protege las horas de neon: con 1 petición cada < 5 min el compute no se duerme nunca. eso lo limita el autoscaling de neon fijado en 0.25 CU en main y dev (plan free: 100 CU-h/mes → 400 h; al agotarlas el compute se suspende hasta el mes siguiente y solo se apagan los likes).

  la cookie visitor es HttpOnly, así que ningún script de la página puede leerla aunque hubiera un XSS, y SameSite=Lax impide que otra web lance un PUT o DELETE en nombre del lector, porque el navegador no envía la cookie en esas peticiones desde otro sitio.

  por último, todo lo que llega del cliente se valida antes de tocar la db: el path se decodifica y normaliza (400 si no tiene forma de path) y se comprueba contra el `Set` de paths que salen de las colecciones (404 si no existe), así nadie puede crear likes de contenidos inventados. `?section=` se compara con las secciones del mapa colección → sección y `?paths=` tiene un máximo de 50. las queries usan parámetros, nunca concatenación de strings, para evitar inyección SQL.

- **privacidad**

  lo único que guardo de cada lector es un uuid aleatorio, junto al path que le gustó y la fecha. no guardo ip, email, nombre ni nada que lo identifique fuera de mi web. la cookie visitor no existe hasta que el lector da su primer like, solo se envía a /api/likes y dura 6 meses. no la comparto con nadie ni la uso para nada más que saber si ese lector ya dio like.

  en europa, la directiva de cookies (en españa, el art. 22.2 de la LSSI) exime de pedir consentimiento a las cookies estrictamente necesarias para un servicio que el usuario pide expresamente. en este caso el lector la pide al hacer clic en el corazón, así que entiendo que no necesita banner.

- **caché**

  todas las respuestas de la api llevan `Cache-Control: no-store`, así que ni el cdn ni el navegador guardan copias. `GET /api/likes/:path` no podría cachearse de ninguna forma: `liked` depende de la cookie de cada lector y una copia compartida mostraría el like de otro. el PUT y el DELETE cambian datos, así que tampoco tiene sentido.

  los listados (`?paths=` y `?section=`) sí podrían cachearse, porque devuelven los mismos totales para todos. consideré tres opciones:

  - **caché larga en el cdn (horas)**: el lector daría like, volvería a la home y no vería su like reflejado. para evitarlo tendría que invalidar la caché en cada PUT y DELETE, y eso añade complejidad que no compensa.
  - **caché en el navegador (`max-age`)**: solo ahorra peticiones cuando el mismo lector repite visita, y no puedo invalidarla, así que vería números viejos durante horas.
  - **caché corta en el cdn (`s-maxage` de unos segundos)**: es la opción razonable, pero con el tráfico actual neon aguanta sin problema y no la necesito.

  prefiero que los números estén siempre al día. cloudflare ya marca `/api` como DYNAMIC y no lo cachea, así que no hace falta ninguna regla para `/api`. si el tráfico crece, la caché corta en los listados es la primera mejora que aplicaría (ver trabajo futuro).

## trabajo futuro

3 elementos que contemplo construir en versiones futuras y que con el _knowledge_ conseguido con esta feature, 2 de ellos podría llevarlos a cabo.

los 2 primeros serían 2 botones más, uno de ellos para compartir el contenido en redes sociales llevándolos a ella y haciendo un breve autofill o simplemente copiar el link en el clipboard y la siguiente relacionada, es otro botón pero esta vez para copiar en el clipboard el propio contenido del post pero en markdown para que el propio lector pueda tenerlo para él o pasárselo lo más fiel posible a una IA.

el tercero, es una idea que he cogido de [alen lobeiras](https://alenlobeiras.com/) y el uso de los websockets tanto en el curso que hice de node como en el de websocket con react: poder ver qué tantas personas están en la web en ese mismo instante. quizá sea algo inútil pero me parece lo suficientemente interesante para aplicarlo y aprender

además, si el tráfico crece, añadiría caché corta en el cdn a los endpoints de listados (`s-maxage` de unos segundos) para ahorrar consultas a neon. para que el lector que acaba de dar like vea su cambio, durante esos segundos el frontend pediría el listado con un parámetro extra (`&fresh=<timestamp>`) que se salta la copia cacheada.

también me gustaría que en los listados (home y secciones) el lector viera a qué contenidos ya les dio like: el corazón relleno solo en los suyos y vacío en el resto, junto al total. no sería un botón (en los listados se sigue sin poder dar like), solo la visualización. ahora no lo hago porque `?paths=` y `?section=` tendrían que leer la cookie y devolver `{ count, liked }` por path, con tres consecuencias: la respuesta dejaría de ser igual para todos y la caché corta de arriba ya no se podría usar (una copia compartida mostraría los likes de otro lector), la db tendría que comprobar además si existe la fila `(path, visitor_id)` de cada path, y cambiaría el contrato del frontend (`counts[path] ?? 0` pasaría a leer objetos). si lo hago, una opción para conservar la caché sería un endpoint aparte, solo con los paths a los que el lector dio like y siempre `no-store`, y dejar los totales como están.

total viejo al navegar justo después de un like (aceptado por ahora, ver "navegación con `ClientRouter`"): para arreglarlo, en `astro:before-preparation` cancelar el debounce, enviar lo pendiente con `send` y envolver `event.loader` para esperar a que `inFlight` quede vacío (comprobando cada ~50 ms, con un tope de ~800 ms para no colgar la navegación). sin nada pendiente no cuesta nada; con algo pendiente, la navegación espera como mucho el tope. otra opción más compleja: que `send` devuelva una promesa esperable (`Map<botón, Promise>`).

varios `LikeButton` del mismo contenido en una página (p. ej. uno arriba y otro abajo): hoy hay uno por página y cada isla React guarda su propio estado. con dos del mismo path no se sincronizarían (clic en uno, el otro no cambia) y cada uno enviaría su PUT/DELETE. tampoco lo resolvía la versión vanilla: su `Map` usaba el botón como clave, no el path. dos islas no pueden compartir un `useState` ni un context (cada `client:*` es un React aparte), así que el estado tendría que vivir fuera de React, en un store a nivel de módulo con clave = path (`shown`, `confirmed`, debounce y en vuelo) que lean todas las islas: propio con `useSyncExternalStore`, o nano stores, que es lo que recomienda astro ([sharing state between islands](https://docs.astro.build/en/recipes/sharing-state-islands/)).

## guía de implementación en c12z

antes de tocar nada de likes, conviene un refactor pequeño en c12z: hoy cada componente escribe su url a mano y el endpoint necesita construir exactamente los mismos paths. el orden está pensado para que cada paso se pueda comprobar por separado.

### 1. refactor previo (sin cambiar nada visible)

1. **rama nueva**: todo el refactor en una rama, para poder compararlo con `main`.

2. **guardar las urls actuales**: `pnpm build` y guardar la lista de páginas generadas (por ejemplo, `find dist -name "*.html" | sort > antes.txt`) y los `href` de esas páginas. sirve para comprobar al final que no ha cambiado ninguna url.

3. **el mapa colección → sección** en `src/config/`, junto a `collection-keys.ts`: `books` → `biblioteca`, `notes` → `notas`, `projects` → `proyectos`, `biases` → `behavior/sesgos`, `mentalModels` → `behavior/modelos-mentales`, `designLaws` → `behavior/diseño`. con `satisfies Record<CollectionKey, string>`, igual que `COLLECTION_KEYS`: si algún día activo `essays` y olvido añadirla, typescript da error.

4. **una función que construye el path**: recibe la colección y el `id` y devuelve `biblioteca/the-mom-test`, ya normalizado en NFC. el `href` es esa misma función con una `/` delante.

5. **sustituir las urls escritas a mano** por esa función, un archivo cada vez:
   - `src/paths/home/lib/sort-content-in-home.ts`: los `href` de libros, proyectos y notas, y el `basePath` de `BEHAVIOR_COLLECTIONS` (ya es medio mapa, el nuevo lo sustituye).
   - `src/paths/books/components/BookCard.astro`
   - `src/paths/projects/components/ProjectCard.astro`
   - `src/paths/notes/components/TimelineItem.astro`
   - `src/paths/behavior/components/card/BehaviorCard.astro` (el `basePath` que recibe)
   - `src/paths/behavior/paths/sources/lib/get-topics.ts` (los `basePath` de sesgos, modelos y diseño)
   - opcional: los `footerUrl` de las imágenes og en `src/pages/og/`.

   las rutas de `src/pages/` no se tocan: las define la estructura de carpetas, no el mapa.

6. **comprobar**: `pnpm build` otra vez, generar `despues.txt` y comparar con `diff antes.txt despues.txt`. si no hay diferencias (ni en páginas ni en `href`), el refactor es correcto y se puede fusionar.

### 2. likes

1. **db**: crear la tabla `likes` en la rama `dev` de neon y probar a mano las queries (insert con `ON CONFLICT`, `count(*)`, `GROUP BY`, prefijo de sección, `EXPLAIN`).
2. **env**: añadir `DATABASE_URL` al schema de `astro:env` en `astro.config.mjs` y el adaptador de vercel si c12z aún no lo tiene.
3. **función de path válidos**: a partir del mapa, `getCollection()` de cada colección y un `Set` de paths, calculado una vez a nivel de módulo. las secciones válidas son los valores del mapa.
4. **endpoints**: `src/pages/api/likes/[...path].ts` (GET, PUT, DELETE) y `src/pages/api/likes/index.ts` (`?paths=` y `?section=`), con `prerender = false` y `no-store`. probarlos con `curl` o un archivo `.http` antes de tener frontend.
5. **componentes**: `Heart`, `LikeCount` y `LikeButton`, en ese orden.
6. **cloudflare**: la regla de rate limit (1 regla, path `/api/likes/*`, 20 peticiones / 10 s por ip, bloqueo 10 s), solo cuando todo funcione en producción.

### decisiones pendientes antes de empezar

- ~~**contenidos en `wip`**~~ decidido: el estado `wip` se elimina; todo contenido publicado acepta likes y el `Set` no filtra por estado.
- ~~**Max-Age de la cookie**~~ decidido: 6 meses (`Max-Age=15552000`), el mismo valor en identificación, PUT y privacidad.
