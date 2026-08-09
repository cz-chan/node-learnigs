# Event Loop

El orden de ejecución de `app2.js` se explica por el **call stack** de V8 y el
**event loop** que provee `libuv`.

1. **Todo el código SÍNCRONO se ejecuta primero**, de arriba abajo, en el callstack. Nada asíncrono puede colarse mientras el stack no esté vacío.
2. Lo asíncrono (`setTimeout`, I/O, etc.) se registra en libuv y su callback queda pendiente. NO se ejecuta en ese momento.
3. Cuando el stack se vacía, el **event loop** empieza a recorrer sus fases y va sacando callbacks de las colas en **FIFO** (First In, First Out): el primero que entró es el primero que sale.

## QUEUE VS. STACK

- **Queue / FIFO** — First In, First Out. Entras por un extremo, sales por el otro. Como la cola del súper. → `push` al final, `shift` del principio.
- **Stack / LIFO** — Last In, First Out. Entras y sales por el mismo extremo. Como una pila de platos: el último que pones es el primero que coges. → `push` y `pop`, ambos al final.

En Node aparecen los dos, en sitios distintos:

- **Call stack** (V8) → Stack / LIFO.
- **Colas del event loop** (timers, poll, check…) → Queue / FIFO.

## Microtasks

Un **microtask** NO es "cualquier código asíncrono". Son exclusivamente:

- `process.nextTick()` → tiene su **propia cola, con prioridad sobre todo**
- Promises (`.then`, `catch`, `finally`, `await`) y `queueMicrotask()`

Un `setTimeout` es asíncrono pero **no** es un microtask: es un _macrotask_, va a
la cola de timers.

Regla clave: **después de CADA callback** que ejecuta el event loop se vacían
por completo las microtasks — primero toda la `nextTick queue`, luego toda la
`promise queue`. No espera a terminar la fase.

## `process.nextTick()`

### Qué hace

`process.nextTick(cb)` encola `cb` para que se ejecute **en cuanto termine la
operación en curso**, antes de que el event loop avance a la siguiente fase.
No es un timer ni una Promise: vive en su propia cola.

```js
console.log("1 - sync");
setTimeout(() => console.log("6 - setTimeout 0"), 0);
setImmediate(() => console.log("7 - setImmediate"));
Promise.resolve().then(() => console.log("5 - promise"));
process.nextTick(() => {
	console.log("3 - nextTick");
	process.nextTick(() => console.log("4 - nextTick anidado"));
});
console.log("2 - sync");
```

Salida (determinista):

```
1 - sync
2 - sync
3 - nextTick
4 - nextTick anidado   ← se cuela ANTES que la promise
5 - promise
6 - setTimeout 0
7 - setImmediate
```

### El nombre está mal puesto

Un "tick" es una vuelta del event loop. Intuitivamente esperarías:

- `nextTick` → en la siguiente vuelta
- `setImmediate` → ya mismo

Pero es **justo al revés**:

| Función            | Cuándo corre realmente                                          |
| ------------------ | --------------------------------------------------------------- |
| `process.nextTick` | **antes** de continuar el loop — no llega a la vuelta siguiente |
| `setImmediate`     | en la fase `check`, es decir **en la siguiente vuelta**         |

La propia documentación de Node reconoce que los nombres deberían estar
intercambiados; se mantienen así por retrocompatibilidad.

### Prioridad: la cola de nextTick gana a todo

El orden en el que se vacían las microtasks es siempre:

1. **`nextTick queue`** — se vacía **entera**
2. **`promise queue`** — y luego esta, entera

Y ojo con "entera": si un `nextTick` encola otro `nextTick`, el nuevo también se procesa **en la misma tanda**, antes de pasar a las promises. Por eso en el ejemplo el `4 - nextTick anidado` sale antes que el `5 - promise`.

Esto ocurre después de cada callback y también al terminar el script síncrono.

### ⚠️ Peligro: starvation (inanición) del event loop

Como la cola se vacía _entera_ antes de continuar, un `nextTick` recursivo **bloquea el event loop indefinidamente**. Los timers, el I/O y todo lo demás nunca llegan a ejecutarse:

```js
function loop() {
	process.nextTick(loop); // el timer de abajo NO se ejecuta JAMÁS
}
loop();
setTimeout(() => console.log("nunca llego"), 0);
```

Con `setImmediate` el mismo patrón **sí** funciona, porque cede el control al loop en cada vuelta y deja pasar a las demás fases:

```js
function loop() {
	setImmediate(loop); // esto sí deja respirar al event loop
}
loop();
setTimeout(() => console.log("sí llego"), 0);
```

**Regla práctica:** para recursión o trabajo repetido usa `setImmediate`, no
`nextTick`.

### Para qué se usa de verdad

1. **Dejar que quien te llama registre sus listeners.** Si emites un evento en el constructor, nadie ha podido suscribirse todavía porque el constructor aún no ha devuelto el objeto:

   ```js
   const EventEmitter = require("events");

   class MiClase extends EventEmitter {
   	constructor() {
   		super();
   		// this.emit('listo'); ← se pierde: nadie escucha aún
   		process.nextTick(() => this.emit("listo")); // ✅ llega
   	}
   }

   new MiClase().on("listo", () => console.log("recibido"));
   ```

2. **Consistencia de API: que una función sea siempre async.** Si a veces devuelve el callback de forma síncrona y a veces no, provocas bugs sutiles ("Zalgo"). `nextTick` garantiza que el callback nunca corra antes de que tu función haya retornado:

   ```js
   function leer(valor, cb) {
   	if (cache.has(valor)) {
   		return process.nextTick(() => cb(null, cache.get(valor))); // async siempre
   	}
   	fs.readFile(valor, cb);
   }
   ```

3. **Propagar un error después de haber devuelto el control**, sin lanzarlo en medio de una operación a medio hacer.

## Fases del event loop

El loop recorre estas fases **en orden fijo** y repite la vuelta mientras quede trabajo pendiente:

| #   | Fase                  | Qué ejecuta                                           |
| --- | --------------------- | ----------------------------------------------------- |
| 1   | **timers**            | callbacks de `setTimeout` / `setInterval` ya vencidos |
| 2   | **pending callbacks** | callbacks de sistema aplazados (p. ej. errores TCP)   |
| 3   | **idle, prepare**     | uso interno de Node                                   |
| 4   | **poll**              | I/O: leer/escribir ficheros, red…                     |
| 5   | **check**             | `setImmediate`                                        |
| 6   | **close callbacks**   | eventos `close` (p. ej. `socket.on('close')`)         |

Y entre callback y callback, siempre: **nextTick → promises**.

Antes de la primera vuelta, cuando el script síncrono termina, también se vacían las microtasks. Por eso una Promise resuelta sale antes que un `setTimeout(fn, 0)`.

## Notas importantes

- Un callback **nunca** se ejecuta hasta que el **call stack de V8** esté vacío, aunque su temporizador ya haya vencido. `setTimeout` garantiza un tiempo **mínimo**, no exacto: si el hilo está ocupado, el callback se retrasa.
- Los callbacks **no interrumpen** el código en ejecución. No hay preemption: el event loop solo avanza cuando le devuelves el control.
- **No existe una "prioridad" de los timers.** Lo que hay son fases en orden fijo. Como `timers` va antes que `poll`, si el loop está empezando una vuelta y ambos están listos, el timer sale primero — pero **no es una regla universal**: desde _dentro_ de un callback de I/O (fase `poll`), un`setImmediate` se ejecuta en la fase `check` de esa misma vuelta, mientras que un `setTimeout(fn, 0)` tiene que esperar a la fase `timers` de la vuelta siguiente.

  ```js
  const fs = require("fs");
  fs.readFile(__filename, () => {
  	setTimeout(() => console.log("setTimeout 0"), 0);
  	setImmediate(() => console.log("setImmediate"));
  });
  // => setImmediate SIEMPRE antes que setTimeout 0
  ```

(En el nivel superior del módulo, en cambio, ese mismo par es **no determinista**: depende de lo que tarde en arrancar el proceso.)

## Por qué `setTimeout(fn, 0)` y `setTimeout(fn, 1)` empatan

Node hace **clamp del delay a un mínimo de 1 ms**, así que un `0` se convierte en `1`. Al tener el mismo vencimiento, el desempate es el orden de registro (FIFO). Por eso en `app2.js` sale `B Timeout` (1 ms) antes que `C Timeout` (0 ms).

## Docs

- [https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick](https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick)
- [https://www.builder.io/blog/visual-guide-to-nodejs-event-loop](https://www.builder.io/blog/visual-guide-to-nodejs-event-loop)
