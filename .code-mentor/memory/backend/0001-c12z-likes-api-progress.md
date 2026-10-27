---
status: in-progress
topic: API de likes para c12z (Astro + Vercel + Neon)
concepts:
  [
    astro-endpoints,
    serverless,
    neon,
    postgres,
    sql,
    cookies,
    httponly,
    uuid,
    idempotencia,
    unicode-nfc,
    fetch,
    debounce,
    optimistic-update,
  ]
level: mid (node/ts) · junior (sql) · trainee (promesas/async avanzado)
mode: guided-feature
updated: 2026-10-27
---

## Agreement

Objetivo: la API de likes de `own-14-create-heart-for-c12z/docs.md` funcionando en own-14 y luego pasarla a c12z. Lo que aprendo: conectar un sitio estático con endpoints, db y cookie.
Tú: mapa colección→sección + buildPath(), Set de paths válidos, Neon (tabla + queries), astro:env, los 5 endpoints (validación, cookie, SQL, status codes), lógica del `<script>` de LikeButton (estado, fetch, debounce, pagehide/keepalive) y fetch de LikeCount.
Yo: colecciones .md de prueba, `likes.http`, Heart, HTML/CSS/aria/feedback de LikeButton y LikeCount (con helpers tipo `render(state)`), apoyo de sintaxis/API.
Hecho: todo `likes.http` responde como dice docs.md, y el like sobrevive a recargar.

    [LikeButton] ─PUT/DELETE/GET─▶ [api/likes/[...path].ts] ─SQL─▶ [Neon: likes]
    [LikeCount]  ─GET ?paths/?section▶ [api/likes/index.ts]  ─SQL─▶      TÚ
     UI: yo · lógica fetch: TÚ        TÚ  ├─ validar path ◀── Set paths válidos ◀── mapa + buildPath (TÚ)
                                           └─ cookie visitor (uuid)                                 (TÚ)
    [colecciones .md de prueba] yo

## Plan

- [x] 0. Setup: colecciones de prueba + `likes.http` (yo)
- [x] 1. Mapa colección→sección + `buildPath()` con NFC
- [x] 2. Neon: tabla `likes` + queries a mano (ON CONFLICT, count, GROUP BY, prefijo, EXPLAIN)
- [x] 3. `DATABASE_URL` en astro:env + conexión `@neondatabase/serverless`
- [x] 3b. Adapter de likes: DTOs de entrada (los 3) + contrato (abstract class) + implementación Neon con zod
- [x] 4. Set de paths válidos + secciones válidas (`wip` eliminado)
- [x] 5. `GET /api/likes/:path`
- [x] 6. `PUT` + `DELETE` con cookie (Max-Age 6 meses, Path=/api/likes)
- [x] 7. `GET ?paths=` + `?section=` (lista blanca de query params)
- [x] 8a. Tú: lógica de LikeButton + LikeCount (8a.1–8a.6 ✅; 8a.7 total viejo al navegar aceptado sin hacer)
- [x] 8b. Yo: UI (Heart, markup, estilos, feedback, aria) y prueba end-to-end
- [x] 8c. Tú: pasar LikeButton a isla React (8c.1–8c.6 ✅; LikeCount se queda vanilla). Map→useState (shown) / useRef (confirmed, wanted, timer, inFlight); onClick en JSX; caché localStorage visual (opción A).
- [ ] 9. ← actual. Pasar a c12z (borrar health.ts, old-*, send comentado en like-button.ts; checklist de despliegue)

## Current step

2026-10-27 9 (limpieza en own-14 antes de c12z): no-store + 500 genérico ✅ con `handleError` (`src/likes/presentation/handle-error.ts`) + try/catch en los 5 handlers. Done check: db falsa → 5×500 JSON no-store genérico; db dev → 200/404 con no-store. Quedan: borrar health.ts, old-*, send comentado; brechas de despliegue. Pendiente mío: node_modules quedó con layout pnpm (propuesto rm -rf + bun install, sin respuesta).

2026-10-27 FIN DE SESIÓN. Nada pendiente en own-14. Próxima sesión (nueva): paso 9 → limpieza (health.ts, old-*, send comentado, no-store, 500 genérico) + brechas de despliegue (rate limit Cloudflare, cerrar *.vercel.app, límites de gasto Neon/Vercel, rol db mínimo privilegio). Opcionales anotados abajo.

2026-10-27 8c.6 ✅ → 8c cerrado. Done check navegador OK (localStorage `likes:<path>` se crea; Slow 4G ❤️ con GET pending; borrar cookie → ❤️ caché → 🤍 GET). SIGUIENTE → 9: pasar a c12z (borrar health.ts, old-*, send comentado en like-button.ts; checklist de despliegue abajo). Pendiente de él: cabecera de readCache/saveCache describe pasos que no hace ("lo elimino y lo vuelvo a hacer").

2026-10-26 8c.6 en curso. Re-explicado con traza (parpadeo, localStorage, por qué en useEffect). Pregunta confirmed-desde-caché: respondió mal (creía PUT comparando con shown; creía que flush guarda en caché). Corregido con traza: clic invierte → DELETE (send compara confirmed vs wanted); flush envía al servidor → con confirmed=true de caché y wanted=false inicial, borra un like real sin clic. Entendido. SIGUIENTE: escribe pieza 1 (readCache/saveCache fuera del componente), luego 2 (leer en useEffect[path], solo setShown) y 3 (guardar tras GET OK y en onClick si count !== null).

2026-10-23 FIN DE SESIÓN. 8c.5 ✅. 8c.6 sin empezar (nada escrito en LikeButton.tsx); plan y docs.md listos (ver entrada siguiente). Comentarios de LikeButton.tsx corregidos por mí a petición suya (wanted/timer/inFlight, flush, useEffect pagehide, onClick shown, cabecera send). Explicado: solo se cachea en páginas visitadas (GET de LikeButton o clic); descartado guardar count desde listados (LikeCount no trae liked, mezcla componentes). PREGUNTA PENDIENTE al reanudar: ¿poner confirmed.current desde la caché? (respuesta esperada: no; es suposición, confirmed = lo confirmado por servidor; si se pusiera, onClick y flush enviarían basándose en un dato no confirmado). Al reanudar: mapa general primero.

2026-10-23 8c.5 ✅ (flush + pagehide + cleanup al desmontar; done check navegador OK). SIGUIENTE → 8c.6 parpadeo: ELEGIDA opción A ampliada (localStorage guarda {liked, count}) 2026-10-23; docs.md l.49 + "estados del botón" actualizados (caché visual, no decide, GET pisa, número puede saltar). Pasos: 1) helpers readCache/saveCache(path) fuera del componente, try/catch (modo privado lanza), clave `likes:${path}`, JSON.stringify; readCache valida forma (liked boolean, count number) → si no, null; 2) leer al principio del useEffect [path], antes del fetch: si hay valor → setShown(cache); NO tocar confirmed (es una suposición, no lo confirma el servidor; sigue null → clics bloqueados); 3) guardar tras GET OK y en onClick solo si count !== null. Done check: like → recargar con Slow 4G → ❤️ al instante sin número, luego número; borrar cookie → ❤️ y el GET lo corrige a 🤍. Antes decidido: Problema: al cargar sale 🤍 sin número hasta que llega el GET y luego ❤️ 32. Opción A: localStorage por path (liked) leído en useEffect (no en el useState inicial → hydration mismatch con el HTML del servidor). Opción B: aceptarlo (ya hay CSS atenuado hasta hidratar + "cargando…"). Después: cerrar 8c → pasar a c12z (borrar health.ts, old-*, send comentado en like-button.ts; checklist de despliegue abajo).

2026-10-23 8c.4 ✅ (pieza 2: wanted/timer/inFlight refs + send + debounce; done check navegador OK). SIGUIENTE → 8c.5: enviar el pendiente con keepalive al salir. Dos casos: a) pagehide (cerrar/recargar/otra web) → listener en useEffect con cleanup removeEventListener; b) navegación ClientRouter → Astro desmonta la isla en astro:after-swap (comprobado en node_modules/astro/dist/runtime/server/astro-island.js) → cleanup del useEffect. Ambos llaman a una `flush` (clearTimeout + si wanted≠confirmed → fetch keepalive). Ojo 8a.7: el GET de la página nueva puede adelantar al PUT (aceptado). Luego 8c.6 parpadeo. Pendiente menor: comentario cabecera de `send` y bloque duplicado en el if de `send`.

2026-10-22 FIN DE SESIÓN. Hecho tras checkpoint: (TÚ) onClick con confirmed null → showLoading() + return; (yo) showLoading() "cargando…" en zona UI; CSS `astro-island[ssr] .likeButton` atenuado + cursor progress hasta hidratar (Astro quita `ssr` al hidratar; sin :global, css modules solo renombran clases). Explicado: hidratación (client:load = hidrata cuando baja el JS; antes el botón es html sin onClick; en dev más lento que en build). SIGUIENTE → 8c.4 pieza 2: timers + inFlight useRef + send. Al reanudar: mapa general primero.

2026-10-22 8c.3 ✅ (useEffect [path] + loadLike async dentro + void; sin cleanup: path no cambia en la isla) y 8c.4 pieza 1 ✅ (confirmed = useRef<boolean|null>(null); try → liked; catch → false (opción B, idempotente); onClick sale si null). Done check Slow 4G OK: no deja dar like hasta que carga. Comentarios corregidos por mí a petición suya. SIGUIENTE → 8c.4 pieza 2: timers + inFlight como useRef, send (copiar de old-like-button.ts: Map→.current, sin button/dataset), debounce en onClick con clearTimeout/setTimeout. Luego 8c.5 cleanup al desmontar envía pendiente (keepalive) + pagehide. Abrir sesión nueva.

2026-10-22 8c.2 ✅ (useState<LikeView> + onClick: liked una vez, ternario null, setShown objeto nuevo; probado en navegador). Archivos vanilla renombrados: old-LikeButton.astro, old-like-button.ts, old-like-view.ts (copia; like-view.ts sigue en uso por LikeCount y el tipo). UI (yo): span del número no se pinta si count null (sin hueco; acepta salto pequeño al cargar). Pendiente menor del usuario: showFeedback(liked) en vez de !shown.liked, comentarios l.20/23-24 desfasados, console.log({shown}). SIGUIENTE → 8c.3 useEffect: GET inicial + cleanup (valor inicial vuelve a count null).

2026-10-22 8c: React instalado (bun; react 19.3.1, @astrojs/react 7.0.0) + react() en astro.config + jsx en tsconfig. Decidido: LikeCount se queda vanilla (1 petición/página; React daría N). Decidido: 1 LikeButton por página → estado dentro de la isla; varios botones mismo path = store fuera de React por path (nanostores/useSyncExternalStore) apuntado en docs.md trabajo futuro (el usuario lo señaló; el Map vanilla tampoco lo resolvía: clave = botón, no path). docs.md accesibilidad actualizado (sr-only, no aria-label). 8c.1 ✅ (yo): src/components/react/{Heart.tsx, LikeButton.tsx, likes.module.css}; [...slug].astro usa LikeButton client:load. node_modules mezclado pnpm+bun por mi error → usuario debe `rm -rf node_modules && bun install`. ACTUAL → 8c.2 (TÚ): shown con useState + onClick optimista + showFeedback. Siguen: 8c.3 useEffect GET+cleanup · 8c.4 useRef confirmed/timer/inFlight + send · 8c.5 cleanup al desmontar envía pendiente (keepalive) · 8c.6 parpadeo localStorage (decidir).

2026-10-22 8b ✅ (done check navegador OK del usuario). ACTUAL → 8c islas React: acordar nivel React + instalar @astrojs/react.

2026-10-22 8b en curso (yo): API e2e con curl contra dev 21/21 OK (db limpiada: the-mom-test 32, notas/the-mom-test 1). UI: aria-label quitado del botón (pisaba el número) → `.sr-only` "me gusta" en LikeButton y LikeCount; `.count` min-width 2ch + tabular-nums (sin salto al llegar el número); comentarios Astro `{/* */}` (no llegan al HTML). astro check 0. FALTA: done check navegador del usuario. Conocido (no bloquea): clic antes de que responda el GET inicial no hace nada (onClick sale si no hay shown).

2026-10-21 FIN DE SESIÓN: 8a ✅ cerrado. Done check 8a.6 OK en navegador (enlaces sin F5: counts, número del botón, PUT al segundo). SIGUIENTE → 8b (yo): repaso UI + prueba e2e completa. Abrir sesión nueva. Al reanudar: mapa general primero.

2026-10-21: 8a.2 por piezas (pide explicación de cómo y porqué de cada pieza para escribir sus propios comentarios).
✅ pieza 1: `shown.set` + `render` con `const view` en try y catch; `console.error(error)` (no se ve en la página, solo DevTools). ✅ pieza 2: `onClick` (invierte, count ±1 si no null, set, render, showFeedback) + `addEventListener` en el for; done check OK en navegador.
✅ pieza 3: `timers` Map (módulo) + `send` + clearTimeout/setTimeout en onClick. Done check OK en navegador: PUT 201, DELETE 200, recarga mantiene, 2 clics rápidos = 0 peticiones. 8a.2 ✅
✅ 8a.3: `inFlight` Set + `send` con add antes del try, delete en finally, return en catch (no reintenta), `void send(button)` al final si OK. Done check OK con Slow 4G (DELETE sale tras responder el PUT; recarga 🤍).
✅ 8a.4: `flush` (for…of sobre shown, clearTimeout, compara con confirmed, fetch keepalive) + `window.addEventListener("pagehide", flush)` al final. Done check OK: clic + recarga rápida mantiene estado.
Conocido (no bloquea): móvil cerrando desde selector de apps puede no lanzar pagehide → `visibilitychange` (hidden) sería 1 línea más; el GET de la página nueva puede adelantar al PUT keepalive (raro, se corrige al recargar).
2026-10-21 8a.5 por piezas: ✅1 elements+return · ✅2 paths (for…of, push) · ✅3 section (main?.dataset.likesSection) · ✅4 URLSearchParams con objeto (fallos: string en vez de objeto → `clave=`; sin `/` inicial; section con paths.join) · ✅5 fetch+res.ok (Error con status)+json (Record<string,number>) · ✅6 repartir recorriendo elements (no counts) `?? 0` + continue · ✅7 catch → renderCount(null) en todos. astro check 0 errores; API ?section=biblioteca → the-mom-test 32. 8a.5 ✅.
✅ 8a.6a like-count.ts con astro:page-load (elements dentro). ✅ 8a.6b like-button.ts initButtons en astro:page-load (pagehide fuera). Falta: done check navegador de 8a.6b.
8a.7 ACEPTADO, NO SE HACE (2026-10-21): total viejo al navegar <1 s tras un like se acepta por ahora (like no se pierde; se corrige al recargar). Revertido a send viejo (Set); send nuevo + request quedan comentados en like-button.ts (borrar antes de pasar a c12z). docs.md: viñeta "navegación ClientRouter" dice aceptado + arreglo en "trabajo futuro" (versión simple: before-preparation + esperar inFlight vacío cada 50 ms, tope 800 ms).
SIGUIENTE → done check navegador de 8a.6 (enlaces sin F5: counts salen, botón carga número y clic hace PUT) → cerrar 8a → 8b.
HISTÓRICO: ACTUAL 8a.7 CAMBIO DE PLAN (2026-10-21): la versión de promesas (Map<botón,Promise>, request + .then, recursión) no la entendió tras 3 explicaciones (traza, simulación en scratchpad). Elegida versión simple: send VIEJO (Set) intacto + en astro:before-preparation: clearTimeout + void send de cada botón de shown, y envolver event.loader con bucle `while (inFlight.size > 0 && no pasó el tope ~800 ms) await esperar(50)`. Vale porque send viejo hace delete en finally y add del reenvío sin pausa (síncrono). Pasos: 1) deshacer (descomentar send viejo, borrar send nuevo y request, inFlight → Set); 2) función esperar(ms) con Promise+setTimeout; 3) listener before-preparation + loader envuelto. Nivel async/promesas: trainee (primera vez) → explicar desde cero, piezas de 2–5 líneas.
DESCARTADO: ACTUAL 8a.7 (opción B elegida 2026-10-21): like + salir rápido → GET de la página nueva antes que el PUT (pagehide no salta con ClientRouter; el timer sí sigue). Plan por piezas: 1) `inFlight` Set → `Map<botón, Promise<void>>`; send síncrona: si hay promesa en vuelo → devolverla; checks → `Promise.resolve()`; si envía: promesa = request(...).then(ok → inFlight.delete + si ok `return send(button)`), set y return (delete en .then, no en finally de async, para que set vaya antes que delete). request async aparte: fetch, res.ok, confirmed.set, return true; catch → console.error, false (no reintenta). 2) `astro:before-preparation`: clearTimeout todos, `send` de cada botón de shown → array; envolver `event.loader` (original guardado, async: await Promise.all, await original()). Tope de espera OBLIGATORIO (Promise.race con ~800 ms–1 s) para no colgar la navegación. Debounce se queda en 1s (decidido). Requisito del usuario: no degradar UX ni carga (sin pendiente = coste 0; con pendiente = máx. el tope). Done check: like + clic a home <1s → home ya trae +1; Network: PUT termina antes del GET.
ANTERIOR ACTUAL 8a.6 navegación ClientRouter (c12z lo usa, confirmado 2026-10-21): módulos se ejecutan 1 vez → al navegar por enlace no hay counts hasta F5. Arreglo: `elements` (y botones) DENTRO de la función + `document.addEventListener("astro:page-load", loadCount)` en vez de `void loadCount()`; cubre 1ª carga, enlaces y atrás dentro del sitio. Primero like-count.ts, luego like-button.ts (el for del final → función llamada en astro:page-load; pagehide de flush se queda). `pageshow`+`persisted` pasa a opcional (solo volver desde otra web). Done check: home → clic a /biblioteca (sin F5) → counts salen; 1 petición por navegación. docs.md "otros detalles" actualizado (navegación ClientRouter + bfcache).
Explicado: `is:inline` no lo arregla (bfcache no ejecuta ningún script; además sin TS, sin import y 1 copia por componente = N peticiones); server islands tampoco (su fetch también es un script; 1 petición por isla; tiraría endpoints 5–7).
Comentarios desfasados de like-button.ts/like-count.ts corregidos por mí a petición suya (2026-10-21): send, flush, initButtons/loadCount (ClientRouter), confirmed/shown/timers, currentBtn→current, dataset→path, import .ts, console.log quitado. astro check 0.
Contexto bfcache (atrás no re-ejecuta scripts → números viejos) → `pageshow` + `event.persisted` → re-llamar loadCount (y loadLike). Error WebSocket en consola = HMR de astro dev, ignorar.
SIGUIENTE (antiguo) → 8a.5 LikeCount (`like-count.ts`, stub): 1 petición por página (`main[data-likes-section]` → ?section=, si no ?paths=) y repartir (`counts[path] ?? 0`), `renderCount`.
Elegido Map para los 3 estados (opción A) aunque hoy haya 1 botón por página; entiende que B (variables sueltas) falla callado con 2 botones.
Yo (2026-10-21): feedback "yuju/ouch" ahora sale encima y sube desvaneciéndose (keyframes en LikeButton.astro, 1.6s, reduced-motion; showFeedback sin timer, reinicia con offsetWidth).
Al reanudar: mostrar primero el mapa general (backend ✅, 8a.1 ✅, 8a.2 actual…), porque se perdió ("no sé por dónde voy"). Confusiones de hoy: qué es showFeedback (UI: yuju/ouch, va en el clic) y dónde se compara (en send, 1s tras último clic).

Paso 8a en curso (2026-10-20). 8a.1 escrito (`loadLike` + `confirmed` Map + for fuera de la función; falta que confirme 31 en navegador). Actual: 8a.2 clic. Decidido: lo que ve el lector vive en otro `Map<botón, LikeView>` (`shown`), no se lee del DOM (consistencia con `render(state)` y `confirmed`).
Scripts movidos a `src/likes/client/` (2026-10-20): `like-view.ts` (yo: LikeView, render, showFeedback, renderCount, exportados), `like-button.ts` (tu loadLike, movido tal cual), `like-count.ts` (stub 8a.5). Componentes usan `<script src>` (Astro lo procesa igual; cualquier otro atributo lo desactiva). Importar solo lo que se usa (noUnusedLocals). 8a.5 (LikeCount) sin empezar, pospuesto por elección.
8a.1 stuck: no sabía empezar (hint 5 con loadLike completo + explicación por bloques); creía que `confirmed` guarda lo que ve el cliente (→ es lo confirmado por el servidor; lo que ve el lector es otro estado); preguntó si el Map se limpia (→ se sobrescribe con set); metió el `for` dentro de `loadLike` (nunca se llama). Pendiente menor: catch con mensaje genérico sin path/status → volver a `console.error(error)`.

8a dividido: 8a.1 GET al cargar → render + guardar `liked` confirmado (error → `render(b, {liked:false, count:null})`, comprobar `res.ok`) · 8a.2 clic optimista + showFeedback + debounce 1s + PUT/DELETE · 8a.3 una sola en vuelo (opción A) · 8a.4 pagehide + keepalive · 8a.5 LikeCount: 1 petición por página (`main[data-likes-section]` → ?section=, si no ?paths=) y repartir (`?? 0`).
Hecho por mí (sin commit): `src/layouts/Layout.astro`, `src/components/{Heart,LikeButton,LikeCount}.astro` (markup, CSS por `aria-pressed`, helpers `render`, `showFeedback`, `renderCount`; zona `// lógica (TÚ)`), `src/pages/[...slug].astro` (getStaticPaths: ruta sección `kind:"section"` + rutas contenido `kind:"content"`), `src/pages/index.astro` (home, 4 por sección). Cargando = vacío sin número. astro check 0 errores; páginas 200 (incl. ñ).
Explicado: build vs navegador; catch-all vs carpetas por sección (en c12z carpetas OK si las páginas usan ContentRoute; carpeta = valor del mapa; db sin `pages/`).
Decidido pagehide: se envía aunque haya petición en vuelo (acepta desorden en ese caso) y sin red se pierde (keepalive no entrega sin conexión). docs.md actualizado.
Done check 8a.1: /biblioteca/the-mom-test → 31 (relleno si hay cookie); /biblioteca/la-sociedad-del-cansancio → 0.

Restos del paso 7 (no bloquean): mensaje del 400 de lista blanca sin `: paths or section` (confunde con `?foo=1`, que sí manda uno); erratas en comentarios de index.ts (`proque`, `key()`→`keys()`, `pro`, `dl`, `queire`); comentario l.36 no lista el caso `?paths=a&paths=b`. `health.ts` ya no hace falta como banco de pruebas: borrar antes de desplegar.
Decidido (2026-10-20): petición en vuelo → opción A (una sola en vuelo; al responder, `liked` = confirmado y se compara con lo que ve el lector; si difiere, una petición con el estado final; si falla, no se reintenta sola). Apuntado en docs.md, sección interacción. En 8a: `fetch` no lanza con 400/500 → comprobar `res.ok` antes de leer el cuerpo.

Decidido (2026-10-20): listados (`?paths=`/`?section=`) siguen sin cookie. Visualizar en listados si el lector dio like (no botón) → apuntado en docs.md "trabajo futuro" (rompe caché compartida; alternativa: endpoint aparte no-store solo con sus liked).
Decidido (2026-10-20): index.ts es lista blanca: exactamente un parámetro y que sea `paths` o `section`; cualquier otro (ambos, ninguno, desconocido) → 400 + no-store. docs l.166/208 actualizados. Si se añade `&fresh=` (trabajo futuro), meterlo en la lista.

Paso 7 (`src/pages/api/likes/index.ts`, docs l.135–210): GET con `({ url })`; `?paths=` → `LikesByPathsDTO` → `countByPaths`; `?section=` → `LikesBySectionDTO` → `countBySection`; ninguno → 400; ambos → decidir (400 o prioridad). Sin cookie. `no-store` en TODAS las respuestas, también errores (health.ts lo omite aquí). Copiar lógica de health.ts. Después: borrar health.ts antes de desplegar.
Comentario del GET en `[...path].ts` l.10–28 aún menciona `url`/`?visitor=`/"paso 6" y "en qué path está el visitor" (no exacto: params.path = contenido pedido). `aYear` en `config/cookies.ts` sin usar.

Estado del adapter (paso 3b, todo ✅ y verificado con curl contra rama dev): DTOs (`ContentLikeDTO`, `LikesByPathsDTO`, `LikesBySectionDTO`) con `create()` → `[CustomError, undefined] | [undefined, DTO]`; contrato `LikesDatasource` con JSDoc; `NeonLikesDatasource`: getStatus (count + EXISTS), countByPaths (`= ANY` + rellena 0), countBySection (`LIKE ${section + "/%"}`, sin 0), addLike (guarda null→500, INSERT ON CONFLICT RETURNING 1 → created, count después, liked true), removeLike (DELETE solo si visitorId, count fuera, liked false). health.ts = banco de pruebas con GET/PUT/DELETE por query params (BORRAR antes de desplegar).

Paso 4: `src/config/valid-paths.ts` (for…of COLLECTION_KEYS → `await getCollection` → `ContentRoute.getPath` → `ReadonlySet`). ContentLikeDTO: 1º forma (regex) → 400, 2º `!VALID_PATHS.has(data.path)` → 404. `?section=`/`?paths=` siempre 400 (parámetros, no recursos); `?paths=` NO filtra contra el Set (solo lectura, max 50). `wip` eliminado. docs.md actualizado (PUT/DELETE 404, seguridad l.397, decisión wip). Verificado: GET/PUT/DELETE `biblioteca/abd` → 404 sin escribir; the-mom-test 200; Biblioteca/X 400; ñ 200.
Comentario de content-like.dto.ts reescrito (commit 0c8457e).

Opcional: addLike/removeLike en 1 viaje (CTE con resta `count − filas insertadas/borradas` por el snapshot, o `sql.transaction` midiendo si es 1 petición HTTP). El comentario de removeLike dice "no se puede en una consulta": falso.
Infra dev: `astro.config.mjs` `server: { host: '127.0.0.1' }` (Bruno → ECONNREFUSED con [::1]).

Decidido (2026-10-16): PUT sin cookie → el endpoint (capa HTTP, backend) genera el uuid con `crypto.randomUUID()` y crea un `ContentLikeDTO` nuevo con él; `addLike` recibe ese DTO y Neon lanza error si `visitorId` es null. Tipos de salida en `domain/schema/likes.schemas.ts`. Los 0 de `?paths=` los rellena la datasource: el contrato promete "un número por cada path pedido" (`?section=` no rellena: no hay lista con la que comparar). docs l.161 actualizado.

Decidido (2026-10-17): `countBySection` NO rellena 0 (opción A): la datasource solo ve filas de la db, no sabe qué contenidos tiene la sección; el front hace `counts[path] ?? 0` con la lista que ya pinta. Descartado B (rellenar en back con el Set del paso 4).

Resuelto (opción A, ver arriba) — paso 8a: petición en vuelo + nuevo click. El debounce (docs l.335) agrupa clicks antes de enviar, pero si el lector pulsa mientras un PUT/DELETE aún no ha respondido, pueden llegar desordenados (PUT lento llega después del DELETE → db con like, lector ve 🤍). Opciones: A) una sola petición en vuelo: no enviar hasta que responda la anterior; al responder, comparar estado final vs confirmado y enviar si difieren. B) aceptarlo como el caso de error de docs l.339 (raro; se corrige al recargar). Si se elige, actualizar docs.md.

Pendiente despliegue: rate limit Cloudflare (docs l.393: 20 GET / 10 PUT·DELETE cada 2 min por IP, contador común a todo `/api/likes/*`). No bajar a 5–10: IPs compartidas (wifi uni/oficina, CGNAT móvil) y navegación normal ≈7 peticiones/2 min. Ajustar con datos reales de Cloudflare. Recordar `no-store` en TODAS las respuestas de los endpoints reales (health.ts lo omite en `?paths=`/`?section=`).
Otras brechas antes de desplegar: a) la URL `*.vercel.app` va directa a Vercel y se salta el rate limit de Cloudflare → comprobar y cerrar (firewall/rate limit de Vercel o cabecera secreta que solo añade Cloudflare); b) límites de gasto en Neon y Vercel (qué pasa al superar el plan gratis; poner tope si existe); c) rol de db con mínimo privilegio (solo SELECT/INSERT/DELETE en `likes`) en vez del dueño en `DATABASE_URL`; d) borrar `health.ts`; e) 500 genérico sin mensaje interno de Neon. Inflar likes con PUT sin cookie (uuid nuevo cada vez) queda acotado solo si (a) está cerrado.

## Log

### 8a.6 navegación ClientRouter + 8a.7 aceptado (2026-10-21)

- Did: like-count y like-button pasan a `astro:page-load` con la búsqueda de elementos dentro de la función. Decidido aceptar el total viejo al navegar <1 s tras un like.
- Stuck on: no entendió la versión con promesas guardadas en Map + .then + recursión (3 explicaciones: traza, tabla, simulación en Node). Antes: `Request` tapaba la global.
- Solved by: cambiar a una versión simple (sondeo de inFlight) y, al final, aceptar el caso y dejarlo como trabajo futuro.
- Lesson: con `ClientRouter` los scripts de módulo corren una vez por pestaña; lo que debe pasar en cada página va en `astro:page-load` y todo lo que lee el DOM va dentro de esa función. `querySelectorAll` es una foto, no se actualiza sola. Un bug que solo da un número viejo hasta recargar puede aceptarse si arreglarlo cuesta complejidad que aún no dominas: anótalo en el design doc y sigue.

### 8a.5 LikeCount (2026-10-21)

- Did: `loadCount` en `like-count.ts`: elements → paths → section de `<main>` → URLSearchParams → 1 fetch → repartir `counts[path] ?? 0` → catch pinta null.
- Stuck on: no sabía por dónde empezar ni qué hacer con URLSearchParams; le pasó un string (salía `clave=`), olvidó `/` inicial, puso paths.join en la rama section; llamó `paths` a un solo path (shadowing).
- Solved by: piezas pequeñas con traza de valores; ejemplo de URLSearchParams con otro caso (búsqueda).
- Lesson: `URLSearchParams` recibe un objeto `{ clave: valor }`: la clave es el nombre del parámetro que lee el back; si le das un string, lo trata como query ya escrita y todo se vuelve una clave sin valor. Una URL sin `/` inicial es relativa a la página actual y rompe en rutas anidadas. Para repartir datos, recorre la lista completa de lo que pintas (elements), no la respuesta: la respuesta puede omitir los 0.

### 0. Setup — 2026-10-15

- Did (yo): `src/content.config.ts` con 6 colecciones de prueba (incluye `notes/aprendizajes-sobre-el-sueño`, `the-mom-test` en books y notes, un libro en `wip`), `src/config/collection-keys.ts`, `likes.http`.
- Stuck on: nothing.
- Lesson: el `id` de cada entrada es el nombre del archivo; con él y el mapa se construye el path.

### 1. Mapa colección→sección + ContentRoute — 2026-10-15

- Did: `COLLECTION_SECTIONS` con `satisfies Record<CollectionKey, string>` y la clase `ContentRoute` (`getPath`/`getLink`) con NFC, en `src/config/collection-keys.ts`.
- Stuck on: creó `CollectionKey = []` como valor, confundiendo el tipo existente con el mapa nuevo; y creía que NFC convertía `%C3%B1` en `ñ`.
- Solved by: se explicó tipo vs objeto con el ejemplo `designLaws → behavior/diseño`; probó `"dise%C3%B1o".normalize("NFC")` y vio que no cambia.
- Lesson: hay dos problemas distintos con la ñ en una URL. La codificación de URL (`%C3%B1`) se deshace con `decodeURIComponent`. Las dos formas Unicode de la misma letra (ñ compuesta o n + tilde combinable) se igualan con `normalize("NFC")`. Lo que llega del navegador necesita las dos cosas y en ese orden: primero decodificar, luego normalizar. Lo que sale de un archivo (el `id`) solo necesita NFC. Pista para la próxima: si ves `%` en un string, todavía no está decodificado.

### 2. Neon: tabla likes + queries — 2026-10-15

- Did: rama `dev` en Neon (sin auto-deletion), `src/db/schema.sql` (PK `(path, visitor_id)`), `src/db/queries.sql` con INSERT ON CONFLICT RETURNING (multi-fila), count, EXISTS, DELETE, GROUP BY + IN, LIKE de prefijo, EXPLAIN. Probado el error de uuid `'hola'`.
- Stuck on: guardó los paths con dominio (`https://c12z.io/...`); confundió `?paths=` con "likes de un visitor"; varias veces ejecutó solo parte de las queries o en otra rama.
- Solved by: traza de cómo el endpoint consulta con `biblioteca/the-mom-test` y Postgres no encuentra el string con dominio; borró las filas malas con DELETE + LIKE.
- Lesson: la db compara strings exactos: el path que se guarda y el que busca el endpoint tienen que salir de la misma función (`ContentRoute.getPath`), o el like existe pero el count da 0 sin ningún error. `?paths=` y `?section=` no miran el visitor: son totales para todos; solo `EXISTS` (liked) usa la cookie. `EXPLAIN` con `enable_seqscan = off` (en el mismo Run) muestra si una query puede usar el índice: con collation `C.UTF-8`, `LIKE 'biblioteca/%'` se convierte en el rango `>= 'biblioteca/' AND < 'biblioteca0'` y usa `likes_pkey`. Un uuid inválido hace que Postgres lance error: validar la cookie antes de consultar (paso 6).

### 3. Conexión Astro → Neon — 2026-10-16

- Did: schema `astro:env` (`DATABASE_URL`, server/secret), opción A (una variable; local = rama dev, Vercel = main), `src/lib/db.ts` con `neon()`, `api/health.ts` devuelve `{"count":4}` validado con zod. tsconfig → `astro/tsconfigs/strictest`.
- Stuck on: `loadEnvFile()` en db.ts (rompería en Vercel, no hay .env); TS2305 en `astro:env/server` (faltaba `astro sync`); `sql(\`…\`)`en vez de tagged template; query a nivel de módulo; dev server arrancado antes de cambiar`.env`(error "Wrong URL scheme");`count` llegaba como string.
- Solved by: usar `astro:env`; `astro sync`; quitar paréntesis; mover query dentro del GET; reiniciar dev server; `::int`.
- Lesson: en Astro las variables las carga y valida Astro al arrancar, no tú: cambiar `.env` o el schema exige reiniciar el dev server y `astro sync` para los tipos. `` sql`…${v}` `` separa SQL y valores (parámetros $1) y es lo que evita inyección; `sql(`…`)` mezcla todo en un string. Postgres devuelve `bigint` y el driver lo da como string para no perder precisión: castear a `::int` en la query. Lo que devuelve la db es `any`: `as` solo promete el tipo, zod lo comprueba; con `noUncheckedIndexedAccess` `rows[0]` puede ser undefined.

### 3b. DTOs + contrato + adapter Neon — 2026-10-16 → 2026-10-19

- Did: `contentPathSchema` compartido, `ContentLikeDTO`, `LikesByPathsDTO`, `LikesBySectionDTO`, `REGEX.contentPath`.
- Stuck on: arrow function con llaves sin `return` (devolvía undefined); array anidado en LikesByPaths; dedupe antes de decodificar; `.split("=")[1]` en section (searchParams.get ya da solo el valor → undefined → rechazaba todo); `refine` sin mensaje; campo `sections` en plural.
- Solved by: `return` / arrow sin llaves; desestructurar `{ paths }` en el constructor; mover el Set al final; quitar el transform; probar con `pnpm dlx tsx scratch/….ts`.
- Contrato: puso `likedAt` en la salida (columna de la db ≠ lo que promete el contrato); `z.object({count}).default(0)` en vez de `z.record`; comentario de countBySection copiado de countByPaths (decía que rellena 0); no entendía por qué addLike no admite null si el DTO sí → dos momentos del PUT (llega null válido / endpoint pone uuid antes de llamar).
- countByPaths / Postman (2026-10-17): Postman con `https://localhost:4321` → `SSL WRONG_VERSION_NUMBER` + 400 falso; el dev server de Astro es `http`. Antes había pensado que fallaba la db.
- countBySection (2026-10-17): pasó `{ sections }` al DTO (otra vez el plural → "received undefined"); query con `= ${section}/%` (el `/%` quedaba fuera del parámetro, como SQL); faltaba `GROUP BY` → NeonDbError. Preguntó por qué hace falta GROUP BY con una sola sección: la tabla tiene una fila por like.
- addLike (en curso, 2026-10-17): no sabía dónde se crea el uuid (→ endpoint, no datasource); pensó que RETURNING visitor_id servía para devolverlo (→ solo sirve para saber si hubo fila: `[]` = no insertó = created false); creía que visitorId no null = like ya existe (→ cookie ≠ like a ESTE path, el INSERT va siempre); puso `${}` en la lista de columnas.
- addLike (cerrado 2026-10-18): columnas con `${DB_COLUMNS.path}` (sigue siendo valor → `$1='path'`); `.parse(countNewRows)` sin `[0]`; PUT metido en el GET (rompía GET sin visitor y un GET no debe escribir); PUT con visitor devolvía "" (otra vez "cookie = ya dio like"); status con `getStatus(...) ? 200 : 201` (objeto siempre truthy → siempre 200). Pidió el flujo completo sin código: click → endpoint (uuid) → addLike (guarda, INSERT, created, count) → 201/200 + cookie → front. Entendió PUT/DELETE = estado final (idempotente), no toggle; el PUT duplicado solo pasa con front desfasado (2 pestañas, doble click, reintento).
- Lesson addLike: los nombres de columna van en el texto del SQL; `${}` solo ocupa sitio de datos (Postgres planifica antes de ver valores), da igual si el valor sale de una constante. `RETURNING 1` no es para leer datos: solo saber si hubo fila (`length`). Después de INSERT ON CONFLICT la fila existe siempre → `liked: true` fijo; `created` es lo único que distingue 201/200. Un objeto es truthy aunque tenga `false` dentro: comparar la propiedad, no el objeto. El PUT siempre llama a addLike; lo único condicional es qué uuid se usa. `sql` devuelve `any` → tsc no ve `parse(rows)` vs `parse(rows[0])`; solo lo ve zod en runtime.
- removeLike (2026-10-19): copió addLike entero (throw en null, `DELETE INTO … VALUES … ON CONFLICT`, `liked: deleted`, `addLikeSchema`, sin `[0]`); luego `WHERE ${path} AND ${visitorId}` (sin columna ni `=`); creía que `WHERE path = …` solo no borraba nada (borra los likes de TODOS); pensó que envolver en `if` obligaba a duplicar el count; en el endpoint DELETE puso `return {}` si visitor null (front sin count + se saltaba la validación del path). Preguntó cómo la db "recuerda" al usuario tras borrar sus filas (→ no lo hace: la identidad es la cookie `visitor`, leída por nombre y dominio). Bruno ECONNREFUSED 127.0.0.1 → Astro escuchaba en ::1.
- Lesson removeLike: dos métodos que se parecen no tienen las mismas reglas: escribir el JSDoc antes del código y comparar cada línea con él. null en addLike = bug (throw); en removeLike = caso normal (el `if` envuelve solo la query que depende del visitor; lo común va fuera y se ejecuta siempre). `liked` responde "¿existe la fila ahora?", no "¿he cambiado algo?": tras PUT siempre true, tras DELETE siempre false. En SQL cada condición del WHERE es `columna = valor`; menos condiciones = más filas afectadas, sin error. `${}` solo ocupa el sitio del valor (en INSERT faltaba la columna fija, aquí faltaba la columna y el `=`). ECONNREFUSED en local: mira la IP (127.0.0.1 vs ::1) y el puerto con `lsof` antes que el código.
- Lesson: normalizar (decode → NFC) siempre antes de comparar o deduplicar: `"behavior/dise%C3%B1o" !== "behavior/diseño"` y `"a,%61"` son el mismo path repetido. `[...new Set(x)]` es spread, no desestructurar. `refine` sin mensaje da el genérico "Invalid input" (no filtra nada, solo es poco útil). Con `exactOptionalPropertyTypes` el retorno de `create()` es una unión de tuplas; `??` da un valor por defecto, `!` solo le miente a ts. Un contrato sin cuerpo no puede expresar reglas como "rellena 0" o "visitorId no null": van en JSDoc encima del método. El contrato devuelve lo que necesita quien lo usa, no las columnas de la db. Validar cada fila con zod nada más recibirla (frontera), no arrastrar `any` hasta el return. `implements` vs `extends`: sin métodos con cuerpo en el contrato, implements (como el curso). Tener cookie ≠ haber dado like a ESTE path: liked sale de la db. Con el driver de Neon un array JS va como UN parámetro (`$1` = array entero): `IN (${arr})` compara cada path con el array completo y devuelve [] sin error; usar `= ANY(${arr})`. `count(*)` es agregado: aplasta N filas en 1; cualquier columna normal en el SELECT junto a él tiene que ir en GROUP BY (Postgres lo decide antes de mirar datos). Todo lo que va dentro de `${}` es UN valor: si el `%` del LIKE queda fuera, Postgres lo lee como operador. Con Neon serverless el coste está en el número de viajes (≈55 ms cada `sql`), no en la query: juntar queries > afinarlas. Un mismo dato tiene un nombre por capa: `visitor` (HTTP: query/cookie, lo eliges tú) → `visitorId` (DTO, camelCase) → `visitor_id` (columna, snake_case); el endpoint traduce en el borde y la datasource no sabe de dónde vino. Si un error dice SSL/TLS en local, mira `http` vs `https` en la URL antes que el código: la petición no llegó ni al handler.

### 4. Set de paths válidos + errores 400/404 — 2026-10-19

- Did: `src/config/valid-paths.ts` (Set de paths reales desde las colecciones); los 3 DTOs devuelven `CustomError`; ContentLikeDTO comprueba `VALID_PATHS` → 404; endpoints con `error.message` + `error.statusCode`. `wip` eliminado. Antes repasó seguridad/coste: no-store, rate limit, debounce, idempotencia.
- Stuck on: `map(async…)` y luego `forEach(async…)` (promesas pendientes / undefined); `console.log` en un módulo que nadie importaba; `node valid-paths.ts` → `ERR_UNSUPPORTED_ESM_URL_SCHEME 'astro:'`; `if (VALID_PATHS.has(...))` sin `!` (rechazaba los reales, aceptaba los inventados); `notFound` en un error de formato de `?paths=`; `Response.json({ error })` con un `CustomError` → `{"error":{"statusCode":400}}` sin mensaje.
- Solved by: patrón for…of con contenedor fuera del bucle (mostrado con otro ejemplo y luego las líneas); importar el módulo desde health.ts y mirar la terminal de `pnpm dev`; trazar 400 vs 404 con `Biblioteca/X` / `biblioteca/abd` / `biblioteca/abc`; probar con curl.
- Lesson: validar en dos preguntas y en orden: ¿tiene forma? (regex → 400, el cliente escribió mal) y ¿existe? (lista blanca → 404, bien escrito pero no está); la segunda va después de normalizar porque el Set guarda paths en NFC. 404 solo cuando el recurso de la URL no existe; un valor malo en un query param (`?section=`, `?paths=`) es 400. `async` dentro de `map`/`forEach` no espera: para construir algo con `await` usa `for…of` y rellena un contenedor declarado fuera; exporta después del bucle (top-level await). Un módulo solo se ejecuta si alguien lo importa, y `astro:*` son módulos virtuales que solo existen dentro de Astro (no `node`, no `tsx`). `JSON.stringify` de un Error pierde `message` (no enumerable): devuelve `error.message` explícito. Leer cada `if` en voz alta ("si el Set TIENE el path → not found") detecta la condición invertida.

### 5. GET /api/likes/:path — 2026-10-19

- Did: `src/pages/api/likes/[...path].ts` con `({ url, params })`: `params.path` + `?visitor=` → `ContentLikeDTO` → `getStatus` → `no-store` (también en errores). Quitado `decodeURIComponent` de `contentPathSchema` (queda NFC → `.pipe(regex)`). Verificado: 200 (liked true/false tras PUT/DELETE de prueba), n+◌̃ 200, `biblioteca/abd` 404, `Biblioteca/X` 400, `no-store` en las tres.
- Stuck on: probó `url.pathname` en vez de `params.path` (codificado y con prefijo); no sabía de dónde salía `params`; quitó el `.pipe` y puso `.regex()` tras `.transform` (módulo roto → 500 en todo); error sin `no-store`.
- Solved by: explicación del context de Astro (un objeto: url, params, cookies…) y que el nombre sale del archivo `[...path]`; tabla de qué objetos de zod tienen qué métodos; curl con `-I`.
- Lesson: el handler de Astro recibe un objeto (context) y desestructuras lo que necesitas: `params` (segmentos de la ruta, el nombre lo pone el archivo `[...x]`), `url`, `cookies`. `params` y `searchParams.get` ya llegan decodificados; `url.pathname` no. Decodificar dos veces es un bug (`%2574` → `t`): decodifica una vez, en el borde, y saber quién lo hace. NFC sigue haciendo falta porque decodificar no unifica ñ compuesta/descompuesta. En zod cada método devuelve otro tipo de schema: tras `.transform` ya no hay `.regex()`, por eso `.pipe(z.string()…)`; y el orden importa (NFC antes del regex). El path va en la ruta porque es el recurso (GET/PUT/DELETE sobre la misma URL); filtros (`?section=`, `?paths=`) van en query → `index.ts` con `url`. "Todas las respuestas" incluye los errores: compruébalo con `curl -I`.

### 6. PUT + DELETE con cookie — 2026-10-19

- Did: Max-Age 6 meses y `Path=/api/likes` decididos (docs.md l.59, 238, 244, 401, 466). `config/cookies.ts` (`COOKIE_NAME`, `COOKIE_AGE`). GET/PUT/DELETE leen `cookies.get(COOKIE_NAME.visitor)?.value`. PUT: DTO → si `dto.visitorId` null → `randomUUID()` + DTO nuevo (`let likeDto`) → `cookies.set` (HttpOnly, Secure, Lax) tras el check → `addLike` → 201/200. DELETE → `removeLike`, sin set. `contentPathSchema` con "path is required". Verificado con `curl -c/-b`: PUT 201+cookie → GET liked:true → PUT 200 sin cookie → DELETE liked:false (idempotente) → `abd` 404; `no-store` en todo; `astro check` 0 errores.
- Stuck on: pensaba que una cookie mala debía dar 400; no veía por qué validar antes de generar el uuid; creía que el DTO lanzaba error con un uuid malo (es `.catch(null)`); reasignaba la variable local `visitorId` y pasaba el DTO viejo a `addLike` (500); creía que `readonly` impedía leer `dto.path`; `{ dto.path }` sin clave; `COOKIE_AGE` sin export (ReferenceError → 500); faltaba `secure`; `cookies.set` en el GET.
- Solved by: traza de "hola" por el código de health.ts (el `if null` va antes de que el DTO limpie); tabla de `.catch(null)` de su propio DTO; `public readonly` = leer sí, escribir no; atajo `{ path }` = `{ path: path }`; curl `-i`/`-c`/`-b`.
- Lesson: el DTO es un filtro: mete el valor crudo y usa solo lo que sale; las decisiones (¿hay uuid?) se toman sobre `dto.x`, nunca sobre el valor crudo, o compruebas antes de que se limpie. Cambiar una variable local no cambia un objeto ya creado: si el DTO es inmutable, crea otro y pasa ESE. Una cookie basura no es un 400 (el lector no puede arreglarla, es HttpOnly): trátala como "sin cookie" y sobrescríbela con Set-Cookie. Solo el PUT escribe la cookie; GET y DELETE solo leen (privacidad: la cookie nace del clic). Efectos secundarios (cookies.set) después de las comprobaciones. `Path` de la cookie = mínimo privilegio, y cambiarlo después crea una segunda cookie: decídelo antes de desplegar. Un `ReferenceError` en un endpoint sale como 500 HTML: mira imports/exports antes que la lógica.

### 7. GET ?paths= + ?section= (index.ts) — 2026-10-20

- Did: `src/pages/api/likes/index.ts` con `({ url })`: filtro de lista blanca (`searchParams.size !== 1 || clave ∉ {paths, section}` → 400) → `?paths=` → `countByPaths`; si no, `section` sin `if` → `countBySection`. `no-store` en todas. Decidido: listados sin cookie; "liked en listados" (solo visualización) a trabajo futuro; 400 a todo lo no permitido (docs l.166/208). Verificado con 8 curl: 200 paths (abd:0) y section; 400 section=xyz, nada, paths+section, foo, paths+foo, paths repetido.
- Stuck on: no veía por qué hace falta index.ts (→ enrutado por archivo: recurso vs listado); pensaba que "los dos params" no puede pasar (→ la URL es pública: curl/bots/bugs); respuesta por defecto `200 {}` sin no-store; `create(paths)` sin objeto (input `unknown` → tsc no lo ve, 0 errores en astro check); `"no-stroe"`; check de "ambos" puesto después de los `if` que hacen return (inalcanzable → opción B sin querer); `section && paths` como lista blanca (no ve `foo` ni `paths` repetido); añadió la condición nueva al lado de la vieja en vez de sustituirla.
- Solved by: traza de cada query por los `if`; tabla size/1ª clave por caso; hint 5 con `size !== 1 || (key !== "paths" && key !== "section")`; diagrama de conjuntos (if 1 dentro de if 2) para ver el `if` sobrante; curl de los 8 casos.
- Lesson: un handler responde a TODO lo que llega a su URL, no solo a lo que manda tu front: si no decides qué pasa con una entrada rara, lo decide el orden de tus `if`. Para lista blanca hay que mirar lo que llega (`searchParams.size`, `keys()`), no preguntar por lo que esperas (`.get("x")` no ve claves desconocidas ni repetidas). Los rechazos van antes de lo que acepta: el primer `if` con `return` gana. Si la condición A implica la B y responden igual, A sobra (aquí "vienen los dos" ⇒ `size ≥ 2`). Con `input: unknown` tsc no avisa de pasar un string en vez de `{ x }`: solo zod en runtime, prueba con curl. El 400 es para el desarrollador (Network/curl), no para el lector; el mensaje dice qué se acepta sin filtrar datos internos.

### 8a.2 — clic optimista + debounce + PUT/DELETE (2026-10-21)

- Did: `shown.set` antes de cada render, `onClick` (invertir + ±1 + showFeedback), `timers` + `send` (compara shown vs confirmed, PUT/DELETE, confirmed.set).
- Stuck on: no entendía para qué `const view`; dudaba si `console.error` se muestra al lector; `fetch(\`/api/likes/${path}, ${method}\`)`(método dentro de la URL);`timers`creado dentro de`onClick`.
- Solved by: explicación con trazas; el método va en el 2º argumento `{ method }`; mover `timers` a nivel de módulo.
- Lesson: `fetch` recibe dos cosas: la URL y un objeto de opciones (`method`, `headers`, `body`); sin opciones siempre hace GET, así que si una petición "PUT" llega como GET, mira si el método se ha colado en la URL. Un estado que tiene que sobrevivir entre clics (temporizadores, Maps de estado) se crea una vez a nivel de módulo: si lo creas dentro de la función del evento, cada llamada empieza de cero y `clearTimeout` nunca encuentra nada que cancelar. Síntoma: el debounce no agrupa y salen varias peticiones.

### 8a.3 — una sola petición en vuelo (2026-10-21)

- Did: `inFlight` Set; `send` sale si hay una en vuelo; tras respuesta OK se vuelve a llamar para enviar el estado final si cambió.
- Stuck on: creía que `timers` e `inFlight` hacían lo mismo; no entendía por qué `send` se llama a sí misma; puso `inFlight.add` al final del `try` (después del `await fetch`).
- Solved by: línea de tiempo (timers = antes de enviar, inFlight = durante el viaje); traza del send descartado que nadie reenvía; mover `add` antes del `try`.
- Lesson: un "cerrojo" (marcar que algo está en curso) se pone justo ANTES de lo que protege y se quita en `finally`, que se ejecuta siempre, incluso con `return` en el catch. Si lo marcas después del `await`, durante la espera no está puesto y no protege nada. Síntoma: con red lenta salen dos peticiones a la vez. La recursión de `send` termina sola porque la primera comparación (shown === confirmed) corta en cuanto coinciden.

### 8a.4 — pagehide + keepalive (2026-10-21)

- Did: `flush` envía lo pendiente al salir de la página con `fetch(..., { keepalive: true })`.
- Stuck on: no sabía cómo empezar (hint 5 con código explicado bloque a bloque).
- Lesson: los temporizadores mueren con la página; para no perder trabajo pendiente, escucha `pagehide` (una vez, en `window`) y envía con `keepalive`, que deja al navegador terminar la petición aunque la página ya no exista. Duplicar un PUT no pasa nada porque es idempotente (`ON CONFLICT DO NOTHING`). En un bucle, `continue` salta a la siguiente vuelta; `return` saldría de toda la función.

### 8b — UI + prueba e2e (yo, 2026-10-22)

- Did: likes.http entero con curl (21/21); sr-only "me gusta" en vez de aria-label; hueco fijo para el número; comentarios Astro.
- Stuck on: nothing
- Lesson: `aria-label` sustituye todo el texto del elemento para el lector de pantalla: si dentro hay un dato que cambia (el número), no se oye nunca; texto oculto visualmente (`.sr-only`) suma en vez de sustituir.

### 8c.2 — shown con useState (2026-10-22)

- Did: `shown` como `useState<LikeView>`; `onClick` calcula `liked`/`count` y llama a `setShown` con objeto nuevo.
- Stuck on: tipo escrito a mano sin `null` en vez de `LikeView`; `shown.count = 0` (mutar estado + inventar número); creía que `!shown.liked` en showFeedback funcionaba porque "feedback empieza como yuju"; usó `setShown.count`; no veía la suma porque el inicial era `count: null`.
- Solved by: usar el tipo compartido; ternario `null ? null : ±1`; traza de que `setShown` no cambia `shown` hasta el siguiente render.
- Lesson: en React el estado de un render es de solo lectura: se cambia solo con el setter y siempre con un objeto nuevo (si mutas el viejo, React compara, ve el mismo objeto y no repinta). `setShown(x)` no cambia `shown` en esa misma función: `shown` sigue siendo el valor viejo hasta que React vuelve a ejecutar el componente; por eso calcula el valor nuevo una vez en una const y úsala en todo. `null` = "no sé": no lo conviertas en 0, mejor no mostrar número que uno falso.

### 8c.3 + 8c.4 pieza 1 — useEffect GET + confirmed con useRef (2026-10-22)

- Did: `useEffect(..., [path])` con `loadLike` async dentro y `void loadLike()`; `confirmed` como `useRef`, guarda liked del GET (false si falla); `onClick` ignora clics mientras `confirmed` es null.
- Stuck on: no sabía cómo hacer fetch dentro de useEffect (declaró la función sin llamarla; mezcló await con .then que devolvía undefined); no entendía para qué `confirmed`; creía que ref "no se repinta aunque se recargue"; `let` en vez de `const` para el ref; escribió el comentario del `if` sin el `if`.
- Solved by: patrón efecto normal + función async dentro + `void`; explicación sin código (servidor vs lo que ve el lector, null = "aún no sé"); trazas de render.
- Lesson: el efecto no puede ser async porque React espera que devuelva nada o un cleanup, no una promesa: declara la función async dentro y llámala con `void` (nadie espera el resultado; ella misma hace setState). `useRef` = caja que sobrevive a los re-renders y cuyo cambio no repinta (F5 sí la borra): para lo que hay que recordar pero no se ve. Si hay un estado "aún no sé" (null), bloquea las acciones que dependen de él, o la respuesta que llega tarde pisará lo que hizo el usuario.

### 8c.4 pieza 2 — wanted/timer/inFlight + send + debounce (2026-10-23)

- Did: refs `wanted` (último liked del lector), `timer` (id del setTimeout), `inFlight` (boolean); `wanted.current` actualizado junto a cada setShown (GET try/catch + onClick); `send` async dentro del componente (lee solo refs + path; `inFlight=true` antes del fetch, false en finally, `void send()` tras el finally); debounce en onClick con clearTimeout + `setTimeout(send, 1000)`. Done check navegador OK (1 clic → PUT 201; 2 rápidos → 0; Slow 4G PUT→DELETE en serie; recarga mantiene).
- Stuck on: PUT no salía y DELETE sí → `send` leía `shown.liked` (valor del render anterior, stale closure) y había invertido `method` para compensar; no veía para qué `send` si ya había fetch en useEffect (GET vs PUT/DELETE); dudas con clearTimeout y con el `void send()` final; faltaba `inFlight.current = true`.
- Solved by: traza de renders (cada render = llamada nueva, `shown` constante local) + ejemplo JS puro de closure; tabla GET (efecto, al montar) vs PUT/DELETE (evento, tras clic); traza con red lenta de un clic perdido sin `void send()`.
- Lesson: en React cada render es una llamada nueva a la función del componente y `shown` es una constante de esa llamada; `setShown` no la cambia, pide otro render con otra constante. Una función creada en un render (onClick, el callback de setTimeout, una async tras await) ve para siempre el estado de ESE render. Si una función se ejecuta "más tarde" y necesita el valor de ahora, léelo de un `useRef` (mismo objeto en todos los renders) que actualizas a la vez que el estado. Síntoma típico: la lógica "va un clic por detrás" o te ves tentado a invertir una condición para que funcione. Acciones del usuario (clic) van en manejadores de eventos, no en useEffect.

### 9a — no-store + 500 genérico con handleError (2026-10-27)

- Did: `handleError(error: unknown): Response` (CustomError → su status/mensaje; resto → console.error + 500 genérico; siempre no-store) en `src/likes/presentation/`; try/catch con `return handleError(error)` en getStatus, addLike, removeLike, countByPaths, countBySection. Imports con `.ts`.
- Stuck on: olvidó `console.error` (error invisible también para él); en el catch de countByPaths faltaba `return` y no sabía qué pasaba.
- Solved by: traza: Response creado y descartado → cae al bloque de section → 400 "section" con Neon caído.
- Lesson: en Astro un error lanzado en un endpoint no llega a ningún middleware de errores como en Express 5: Astro devuelve su propio 500 (HTML, sin no-store, en dev con el nombre del error). Captúralo tú y traduce con una función que DEVUELVE un Response; sin `return` delante, ese Response se pierde y la función sigue ejecutándose (tsc no avisa). Al cliente, mensaje genérico; a ti, `console.error` con el detalle. No pongas helpers en `src/pages/`: cada .ts ahí es una ruta.

### 8c.6 — caché visual en localStorage (2026-10-26 → 2026-10-27)

- Did: `readCache(path)` (getItem `likes:${path}`, JSON.parse a `unknown`, narrowing con `typeof`/`in`, null si falla) y `saveCache(path, view)` (setItem + stringify, try/catch silencioso) fuera del componente; leer en el cuerpo del `useEffect([path])` antes de `void loadLike()` → `setShown(cached)`; guardar tras el GET OK y en onClick si `count !== null`; confirmed/wanted no se tocan. Done check navegador OK.
- Stuck on: creía que confirmed desde caché haría PUT (comparaba con shown) y que flush guarda en caché; no conocía localStorage; clave distinta en get/set (`path` vs `likes:${path}`); comprobación de objeto invertida (`data !== null && typeof data !== "object"`); creía que había que borrar antes de guardar; dos veces leyó la caché dentro de `loadLike` tras el await (y quitó el saveCache).
- Solved by: traza confirmed/wanted/shown con caché falsa (flush borra un like real sin clic); explicación + ejemplo `readPrefs` (tema oscuro); línea de tiempo t=0 vs t=800; hint 5 con las líneas exactas.
- Lesson: `confirmed` solo lo escribe el servidor; una suposición (caché) solo puede ir a lo que se ve (`shown`), nunca a lo que decide envíos, o `send`/`flush` actuarán sobre datos falsos. localStorage guarda strings (stringify/parse), `setItem` pisa el valor anterior y puede lanzar (storage bloqueado) → try/catch. Lo leído de fuera es `unknown`: valida en positivo con `typeof` + `in` y devuelve null si no encaja. Dentro de una función async, todo lo que va después de un `await` corre cuando llega la respuesta, no al montar: para hacer algo "ya", ponlo antes de lanzar la promesa. Clave de get y set: misma función o misma plantilla, si no el dato existe y nunca se encuentra (como los paths con dominio del paso 2).

### 8c.5 — flush al salir: pagehide + cleanup al desmontar (2026-10-23)

- Did: `flush` (clearTimeout, sale si confirmed === wanted o confirmed null, fetch keepalive con method según wanted); `useEffect(..., [])` registra `pagehide` → flush; cleanup: removeEventListener + `flush()` (navegación ClientRouter: Astro desmonta la isla en astro:after-swap, no hay pagehide). Done check navegador OK (recarga, enlace interno <1 s, entrar con like + recargar rápido sin DELETE).
- Stuck on: no veía si flush era función o useEffect; olvidó `flush()` en el cleanup; luego volvió a hacer addEventListener en el cleanup (listener colgado de isla muerta); sin guarda de `confirmed null` → salir antes del GET mandaba DELETE y borraba un like real; comentarios decían que el efecto "ejecuta" flush / se ejecuta "antes de crear".
- Solved by: reparto QUÉ (flush, función) vs CUÁNDO (useEffect); traza montar A → navegar → montar B → cerrar (flush_A y flush_B); traza de null vs false; comentarios corregidos por mí a petición suya.
- Lesson: un useEffect con `[]` se ejecuta una vez DESPUÉS de montar y su cleanup una vez al desmontar; el cleanup deshace lo que montó ese componente (removeEventListener) y no debe registrar nada nuevo, porque el componente siguiente monta el suyo. `addEventListener(fn)` solo registra fn, no la ejecuta. Una función registrada una sola vez sigue sirviendo si solo lee refs. Cualquier envío automático (debounce, pagehide, desmontar) debe respetar el estado "aún no sé" (null), igual que el clic.

## Where it lives in the repo

- `own-14-create-heart-for-c12z/docs.md` (design doc)
- `own-14-create-heart-for-c12z/src/content.config.ts`, `src/content/**`, `src/config/`
- `own-14-create-heart-for-c12z/likes.http`
- `own-14-create-heart-for-c12z/src/db/` (schema.sql, queries.sql, postgresql.types.md)
- `own-14-create-heart-for-c12z/src/lib/db.ts`, `src/pages/api/health.ts`, `src/pages/api/likes/[...path].ts`, `src/pages/api/likes/index.ts`, `src/config/cookies.ts`, `astro.config.mjs`
- `own-14-create-heart-for-c12z/src/components/react/` (LikeButton.tsx, Heart.tsx, likes.module.css) · vanilla de referencia: `src/components/old-LikeButton.astro`, `src/likes/client/old-like-button.ts`, `old-like-view.ts`
- `own-14-create-heart-for-c12z/src/likes/` (domain/dtos, likes.datasource.ts, domain/errors/CustomError.ts, infrastructure, index.ts), `src/config/regex.ts`, `src/config/valid-paths.ts`

## Course references (revisar antes de pedir ayuda)

- Paso 3: `11-serverless/netlify/functions/variables/index.ts`, `08.2-RESTFull-postgres/src/config/envs.ts`
- Pasos 5–7 validación: `08.2-RESTFull-postgres/src/domain/dtos/todos/create-todo.dto.ts`, `09.1-middleware-pagination/src/domain/dtos/shared/pagination.dto.ts`
- Pasos 5–7 errores→status: `08.2-RESTFull-postgres/src/domain/errors/custom.error.ts`, `src/presentation/middlewares/error.middleware.ts`
- Paso 6 uuid: `13-restAPI-websockets/src/config/uuid/uuid.adapter.ts`, `src/config/validators/uuid/uuid.validator.ts`
- Paso 8a: `13-restAPI-websockets/public/`, `12.1-frontend`

## Assets

- React — useState: https://react.dev/reference/react/useState (oficial)
- React — useEffect (Fetching data with Effects): https://react.dev/reference/react/useEffect (oficial)
- React — You Might Not Need an Effect (Sending a POST request): https://react.dev/learn/you-might-not-need-an-effect (oficial)
- Astro — Sharing state between islands: https://docs.astro.build/en/recipes/sharing-state-islands/ (oficial)
- MDN — localStorage (es): https://developer.mozilla.org/es/docs/Web/API/Window/localStorage (oficial)

- MDN — String.prototype.normalize(): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize (oficial)
- TypeScript 4.9 — operador satisfies: https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html (oficial)
- Postgres — INSERT (ON CONFLICT, RETURNING, multirow VALUES): https://www.postgresql.org/docs/current/sql-insert.html (oficial)
- Postgres — Using EXPLAIN: https://www.postgresql.org/docs/current/using-explain.html (oficial)
- Postgres — Index types (LIKE y collation): https://www.postgresql.org/docs/current/indexes-types.html (oficial)
- Postgres — Identifiers and Key Words (mayúsculas): https://www.postgresql.org/docs/current/sql-syntax-lexical.html (oficial)
- Postgres — Data types: https://www.postgresql.org/docs/current/datatype.html (oficial)
- Postgres — enable_seqscan: https://www.postgresql.org/docs/current/runtime-config-query.html (oficial)
- Neon — Branching: https://neon.com/docs/introduction/branching (oficial)
- Neon — Manage branches: https://neon.com/docs/manage/branches (oficial)
- Neon — SQL Editor: https://neon.com/docs/get-started/query-with-neon-sql-editor (oficial)
- Astro — Environment variables (astro:env): https://docs.astro.build/en/guides/environment-variables/ (oficial)
- Neon — Serverless driver: https://neon.com/docs/serverless/serverless-driver (oficial)
- Node — Environment variables (.env, --env-file, loadEnvFile): https://nodejs.org/api/environment_variables.html (oficial)
- TypeScript — noUncheckedIndexedAccess: https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess (oficial)
- Zod — Basics (parse/safeParse, z.infer): https://zod.dev/basics (oficial)
- Zod — API (uuid, coerce, transform, refine, pipe): https://zod.dev/api (oficial)
- MDN — Cache-Control (no-store vs no-cache): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (oficial)
- Postgres — Data-Modifying Statements in WITH (snapshot): https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-MODIFYING (oficial)
- Astro — Endpoints (params, rutas dinámicas): https://docs.astro.build/en/guides/endpoints/#params-and-dynamic-routing (oficial)
- Astro — cookies.get/set y opciones: https://docs.astro.build/en/reference/api-reference/#cookies (oficial)
- MDN — pagehide: https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event (oficial)
- MDN — fetch keepalive (RequestInit): https://developer.mozilla.org/en-US/docs/Web/API/RequestInit#keepalive (oficial)
- MDN — Object initializer (shorthand `{ a }`): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Object_initializer#property_definitions (oficial)
- Astro — Route priority order: https://docs.astro.build/en/guides/routing/#route-priority-order (oficial)
- Astro — Client-side scripts: https://docs.astro.build/en/guides/client-side-scripts/ (oficial)
- MDN — Response.ok: https://developer.mozilla.org/en-US/docs/Web/API/Response/ok (oficial)
- MDN — RequestInit (keepalive): https://developer.mozilla.org/en-US/docs/Web/API/RequestInit (oficial)
- MDN — pagehide: https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event (oficial)
- MDN — URLSearchParams.size: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/size (oficial)
- MDN — URLSearchParams.keys(): https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/keys (oficial)
- Neon — transaction() en el driver HTTP: https://neon.com/docs/serverless/serverless-driver#issue-multiple-queries-with-the-transaction-function (oficial)
- MDN — URLSearchParams: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams (oficial)
- Astro — View transitions, astro:page-load (scripts de módulo se ejecutan 1 vez): https://docs.astro.build/en/guides/view-transitions/#astropage-load (oficial)
