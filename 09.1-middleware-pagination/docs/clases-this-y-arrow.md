# Clases, `this` y arrow functions

Explicación de cero, usando el código de este proyecto como material.

**Índice**

1. [El problema que existía antes de los objetos](#1-el-problema-que-existía-antes-de-los-objetos)
2. [Los datos solos no bastan: hacen falta operaciones](#2-los-datos-solos-no-bastan-hacen-falta-operaciones)
3. [Cuando necesitas muchos objetos iguales: la clase](#3-cuando-necesitas-muchos-objetos-iguales-la-clase)
4. [Qué es propio de cada ejemplar y qué se comparte](#4-qué-es-propio-de-cada-ejemplar-y-qué-se-comparte)
5. [Qué gana la clase: encapsulación e invariantes](#5-qué-gana-la-clase-encapsulación-e-invariantes)
6. [Si no hay datos que guardar: `static`](#6-si-no-hay-datos-que-guardar-static)
7. [Estado que no son datos: las dependencias](#7-estado-que-no-son-datos-las-dependencias)
8. [Quién decide el `this`](#8-quién-decide-el-this)
9. [Cuándo se pierde el punto (paso a paso)](#9-cuándo-se-pierde-el-punto-paso-a-paso)
10. [La arrow: soldar el `this`](#10-la-arrow-soldar-el-this)
11. [Cuándo necesito arrow: el inventario](#11-cuándo-necesito-arrow-el-inventario)
12. [El árbol de decisión completo](#12-el-árbol-de-decisión-completo)
13. [Este proyecto, evaluado](#13-este-proyecto-evaluado)
14. [Apéndice: entidad, DTO y modelo](#14-apéndice-entidad-dto-y-modelo)

---

## 1. El problema que existía antes de los objetos

Imagina que aún no sabes qué es una clase. Quieres representar un usuario:

```ts
const nombre = "Chema";
const email = "chema@x.com";
const rol = ["USER"];
```

Tres variables sueltas. Ya hay un problema: **nada las une**. Si aparece un segundo usuario tienes `nombre2`, `email2`... y a las tres semanas no sabes cuáles van juntas.

### Solución: el objeto

```ts
const user = { nombre: "Chema", email: "chema@x.com", rol: ["USER"] };
```

Ahora hay **una cosa**. Puedes pasarla entera a una función, meterla en un array, devolverla. El objeto agrupa datos que pertenecen al mismo concepto.

---

## 2. Los datos solos no bastan: hacen falta operaciones

Quieres devolver el usuario sin la contraseña. Escribes una función:

```ts
function toPublic(user) {
  return { id: user.id, nombre: user.nombre, email: user.email };
}

toPublic(user);
```

Funciona. Pero fíjate: esa función **no sirve para nada sin un usuario**. Existe únicamente para operar sobre usuarios. Y sin embargo vive separada, en cualquier archivo, y hay que acordarse de pasarle el dato.

Con diez operaciones (`toPublic`, `validarEmail`, `esAdmin`, `cambiarRol`…) tienes diez funciones sueltas por ahí, todas pidiendo lo mismo por parámetro.

### Solución: meter la función dentro del objeto

```ts
const user = {
  nombre: "Chema",
  email: "chema@x.com",
  toPublic() {
    return { nombre: this.nombre, email: this.email };
  }
};

user.toPublic();
```

Aquí nace `this`. La función ya no recibe el usuario por parámetro: **está dentro de él**, y `this` significa "el objeto en el que estoy".

Este es el concepto central de todo: **datos y las operaciones sobre esos datos, juntos en el mismo sitio**. Eso es un objeto.

---

## 3. Cuando necesitas muchos objetos iguales: la clase

Un usuario está bien. ¿Y mil? No vas a escribir el objeto mil veces con su `toPublic` copiado mil veces.

Necesitas un **molde**: algo que describa cómo es *cualquier* usuario y que fabrique ejemplares concretos.

```ts
class UserEntity {
  constructor(id, nombre, email) {
    this.id = id;
    this.nombre = nombre;
    this.email = email;
  }

  toPublic() {
    return { id: this.id, nombre: this.nombre, email: this.email };
  }
}

const a = new UserEntity("1", "Chema", "chema@x.com");
const b = new UserEntity("2", "Ana", "ana@x.com");
```

**Eso es una clase: un molde.** Nada más.

Las piezas:

| Pieza | Qué es |
|---|---|
| `class` | La descripción, el plano. No es un usuario. Es una receta. |
| `new` | Fabrica un ejemplar: crea un objeto vacío y lo rellena. |
| `constructor` | El rellenado inicial. Lo que hace falta saber para que el objeto exista. |
| instancia (`a`, `b`) | El ejemplar concreto. *Esto* sí es un usuario. |

Molde ≠ ejemplar. `UserEntity` no tiene email. `a` sí.

> **En este proyecto:** `src/domain/entities/user.entity.ts` es exactamente esto. Su constructor pide `id, name, email, emailValidated, password, role, avatar`: es la lista de "qué hace falta para que exista un usuario en mi negocio".

---

## 4. Qué es propio de cada ejemplar y qué se comparte

`a` y `b` tienen **emails distintos** — el dato es de cada uno. Pero `toPublic` es **idéntica** en los dos: el mismo código, letra por letra.

Sería absurdo guardar mil copias de la misma función. Así que JS las guarda **una sola vez**, en un sitio compartido llamado *prototype*, y todas las instancias miran ahí.

```
UserEntity.prototype  →  { toPublic }        ← una copia, compartida
        ↑         ↑
        a         b                          ← cada una con sus datos
   {id:1,...}  {id:2,...}
```

Cuando escribes `a.toPublic()`, JS busca `toPublic` en `a`, no la encuentra, sube al prototype, la encuentra allí, y la ejecuta **poniendo `a` como `this`**.

Retén esa última frase. Es la que explica todo lo que viene después.

> **Regla: los datos son de la instancia, los métodos son del molde.**

---

## 5. Qué gana la clase: encapsulación e invariantes

Hasta aquí la clase parece solo comodidad. Su valor real es otro: **puede impedir que exista un objeto inválido**.

`user.entity.ts`:

```ts
static fromObj(object) {
  if (!name)  throw CustomError.badRequest("Missing name");
  if (!email) throw CustomError.badRequest("Missing email");
  return new UserEntity(...);
}
```

Si falta el email, **no hay usuario**. No existe. Ese es el poder de la clase: hay un único punto de entrada, y ahí pones el guardián.

Y `readonly` en los campos: una vez creado, el email no cambia. La clase no solo agrupa — **protege**.

---

## 6. Si no hay datos que guardar: `static`

Mira `src/config/bcrypt/bcrypt.adapter.ts`:

```ts
export class BcryptAdapter {
  public static hash(password: string) { ... }
  public static compare(password, hashed) { ... }
}
```

¿Cuántos "ejemplares de BcryptAdapter" necesitas? **Ninguno.** No hay nada que guardar. `hash` recibe el password por parámetro, devuelve el hash, y se acabó. No hay estado, no hay `this`.

`static` = **cuelga del molde, no de los ejemplares**. Llamas `BcryptAdapter.hash(x)` sin `new`, sin instancia.

Primera bifurcación real:

```
¿el método necesita datos guardados en el objeto?
├─ NO  → static.    La clase es solo un cajón para agrupar funciones.
└─ SÍ  → instancia. La clase es un molde de verdad.
```

`BcryptAdapter` es un cajón. `UserEntity` es un molde. Las dos son `class`, pero hacen cosas distintas.

---

## 7. Estado que no son datos: las dependencias

Ahora `AuthService`. ¿Qué guarda?

```ts
private readonly jwt: JWTGenerator;
private readonly emailService: EmailService;

constructor(jwt, emailService) {
  this.jwt = jwt;
  this.emailService = emailService;
}
```

No guarda datos de negocio. Guarda **herramientas**. Y las guarda porque sus métodos las necesitan:

```ts
await this.jwt.generateToken({...})
await this.emailService.sendEmail({...})
```

`registerUser(dto)` recibe un parámetro, pero por dentro usa tres cosas. Las otras dos entran por `this`.

**Esto es la inyección de dependencias.** El service no hace `import envs` para sacar la semilla del JWT por su cuenta — eso sería una dependencia oculta. Se la **dan al construirlo**, desde arriba (`presentation/auth/routes.ts`).

El resultado: el mismo `AuthService` sirve con un mailer real en producción y con uno falso en tests. Solo cambias lo que le pasas al constructor.

> **`this` es el canal lateral por donde entran las dependencias, para que no ensucien la firma de cada método.**

---

## 8. Quién decide el `this`

Vuelve a la frase del punto 4: *"la ejecuta poniendo `a` como `this`"*.

**El `this` no está guardado dentro de la función. Se decide en el momento de la llamada, mirando qué hay a la izquierda del punto.**

```ts
const obj = { nombre: "Chema", saludar() { console.log(this.nombre) } };

obj.saludar();   // "Chema"  ← a la izquierda del punto está obj
```

---

## 9. Cuándo se pierde el punto (paso a paso)

### Paso 1: una función se puede guardar en una variable

En JS **las funciones son valores**, como un número o un string. Puedes guardarlas:

```ts
const f = obj.saludar;
```

**No hay paréntesis.** No he llamado a nada. He dicho: *"ve a `obj`, coge la función que está guardada en la propiedad `saludar`, y guárdala también en `f`"*.

Es igual que:

```ts
const n = obj.nombre;   // coge el string y guárdalo en n
const f = obj.saludar;  // coge la función y guárdala en f
```

Nadie se ejecutó. Solo copié un valor.

### Paso 2: ahora la llamo desde `f`

```ts
f();   // undefined
```

**Misma función.** Bit por bit la misma. Pero ahora, a la izquierda del punto… no hay punto. No hay nada. Así que `this` no es `obj`, es `undefined`.

El detalle que lo aclara todo: **la función nunca supo que vivía en `obj`.** Nunca lo guardó. Solo se enteraba en cada llamada, mirando el punto. Sin punto, no se entera.

> Piénsalo como un sobre sin remitente. Cada vez que lo entregas en mano, el destinatario ve quién se lo da. Si lo dejas encima de una mesa y otro lo recoge, ya no hay quién.

### Paso 3: por qué ibas tú a hacer eso

Nadie escribe `const f = obj.saludar` a propósito.

Pero **sí escribes esto**, en `presentation/auth/routes.ts`:

```ts
router.post("/register", controller.registerUser);
```

El segundo argumento es `controller.registerUser`. **Sin paréntesis.** Es exactamente el paso 1: estás cogiendo la función y dándosela a `router.post`. No la estás llamando.

### Paso 4: ¿y por qué no la llamas y ya?

Porque **todavía no hay nada que hacer**. Cuando esa línea se ejecuta, el servidor acaba de arrancar. No ha llegado ninguna petición. No hay `req`, no hay `res`.

Lo que le dices a Express es: *"guarda esta función y ejecútala tú cuando llegue un POST a /register"*.

Y para "guardar esta función" tienes que **entregarla sin llamarla**. Que es justo lo que rompe el `this`.

### Paso 5: Express por dentro, en 5 líneas

Un Express de juguete para ver el momento exacto:

```ts
const rutas = {};

function post(ruta, funcion) {
  rutas[ruta] = funcion;      // ← solo la guarda. No la llama.
}

// --- tú escribes esto al arrancar ---
post("/register", controller.registerUser);
//                └─ aquí la función se separa de controller

// --- minutos después, llega un POST ---
const funcionGuardada = rutas["/register"];
funcionGuardada(req, res);   // ← LA LLAMA. Sin punto. Sin controller.
```

Ahí está. La última línea es el `f()` del paso 2.

Express guardó **una función suelta**. Nunca guardó tu `controller`. No sabe que existe. Cuando la llama, no hay nada a la izquierda de ningún punto.

Si `registerUser` fuera un método tradicional, dentro `this` sería `undefined` y `this.authService` reventaría.

Esto se llama **inversión de control**: no decides tú cuándo se ejecuta tu código.

---

## 10. La arrow: soldar el `this`

Una arrow **no tiene `this` propio**. No lo busca en la llamada — lo hereda del sitio donde fue escrita, y eso queda fijado para siempre.

En `presentation/auth/controller.ts`:

```ts
registerUser = async (req, resp) => { ... }
```

Esto **no es un método**. Es una **propiedad de la instancia** que contiene una función, creada al construir el objeto. Su `this` es el controller, decidido en el `new`. Da igual quién la llame ni cómo: lleva su `this` puesto.

Por eso `this.authService` funciona aunque quien invoque sea Express.

### La comparación que lo resume todo

```ts
class X {
  nombre = "Chema";

  tradicional() { console.log(this.nombre); }   // pregunta el this al llamar
  arrow = () => { console.log(this.nombre); };  // lo trae de fábrica
}

const x = new X();

x.tradicional();  // "Chema"  → hay punto, hay this
x.arrow();        // "Chema"

const a = x.tradicional;
const b = x.arrow;

a();   // 💥 undefined  → se separó, perdió el this
b();   // "Chema"       → lo llevaba dentro
```

**`a()` y `b()` son la diferencia entera.** Todo lo demás son consecuencias de esas dos líneas.

### El precio de la arrow

No es gratis. Deja de estar en el prototype:

- Una copia de la función por cada instancia.
- No la mockeas con `jest.spyOn(Clase.prototype, 'metodo')` — el spy no engancha.
- No hay `super.metodo()` ni override limpio por herencia: se sobrescribe por orden de campos, no por cadena de prototipos.
- No existe antes de instanciar.

### Las tres salidas al mismo problema

```ts
// 1. arrow como campo — lo más común, lo que usa este proyecto
registerUser = async (req, res) => {...}

// 2. bind en el constructor
constructor() { this.registerUser = this.registerUser.bind(this) }

// 3. envolver en el punto de uso — la función nunca se separa
router.post("/register", (req, res) => ctrl.registerUser(req, res))
```

La 3 es la que menos ata: `registerUser` sigue siendo un método normal, testeable, heredable. Cuesta una línea más fea por ruta.

---

## 11. Cuándo necesito arrow: el inventario

Siempre que escribas el nombre de un método **sin paréntesis detrás**. En la práctica:

**1. Rutas de Express**
```ts
router.post("/register", controller.registerUser);
router.get("/validate-email/:token", controller.validateEmail);
```

**2. Listeners de eventos**
```ts
emitter.on("user:created", svc.enviarBienvenida);
process.on("SIGTERM", server.apagar);
```

**3. Temporizadores**
```ts
setTimeout(svc.limpiarTokens, 5000);
setInterval(monitor.comprobar, 60000);
```

**4. Promesas**
```ts
fetch(url).then(parser.procesar).catch(logger.registrar);
```

**5. Métodos de array**
```ts
usuarios.map(mapper.aPublico);
usuarios.filter(validador.esActivo);
```

**6. Middleware**
```ts
app.use(authMiddleware.verificar);
```

Los seis son lo mismo: **le das la función a otro para que la llame él**. Tú no controlas el momento.

### Detección mecánica

> **¿Hay `(` justo después del nombre?**

```ts
controller.registerUser              ← no hay → viaja → arrow
this.authService.registerUser(dto)   ← hay   → no viaja → tradicional
```

### Dónde NO hace falta

Todo lo que llamas tú mismo:

```ts
this.authService.registerUser(dto)
await this.sendEmailValidationLink(email)
UserEntity.fromObj(user).toPublic()
BcryptAdapter.hash(password)
```

Y todo lo `static`: ahí no hay `this` que perder, la pregunta ni se plantea.

### Regla de bolsillo

- **Controllers** → arrow. Sus métodos son handlers, viajan a Express siempre.
- **Services, Entities, Repositories** → tradicional. Los llamas tú, con punto.
- **Adapters de utilidad** (bcrypt, uuid, jwt) → `static` cuando no guardan config.

---

## 12. El árbol de decisión completo

```
¿el método usa this.algo?
│
├─ NO  → static.
│        Arrow vs tradicional: IRRELEVANTE, no hay this que perder.
│        → BcryptAdapter.hash, UserEntity.fromObj
│
└─ SÍ  → método de instancia. La dependencia va al constructor.
         │
         └─ ¿se escribe su nombre SIN paréntesis en algún sitio?
            (router.post, .on(), .map(), setTimeout, .then)
            │
            ├─ NO → TRADICIONAL
            │       → AuthService.registerUser, loginUser,
            │         sendEmailValidationLink
            │
            └─ SÍ → ARROW, o bind, o envolver
                    → AuthController.registerUser, loginUser, validateEmail
```

Dos preguntas, en orden. La primera va sobre **datos**. La segunda sobre **cómo se invoca**. Solo llegas a la segunda si contestaste "instancia" a la primera — por eso la mitad de las discusiones sobre arrow desaparecen si primero te preguntas si hacía falta `this`.

### Lo que NO debe influir en la decisión

- Rendimiento: irrelevante salvo con miles de instancias.
- "Es más moderno": no lo es, es otra cosa distinta.
- Consistencia estética: poner arrow a todo funciona, pero te ata las manos en tests y herencia sin ganar nada donde el método nunca viaja.

---

## 13. Este proyecto, evaluado

| Dónde | Ahora | Debería | Por qué |
|---|---|---|---|
| `BcryptAdapter.hash/compare` | `static` | ✅ | Sin estado |
| `UserEntity.fromObj` | `static` | ✅ | Fabrica, no necesita instancia |
| `UserEntity.toPublic` | método | ✅ | Usa `this.id`, `this.name`… |
| `AuthService.registerUser` | tradicional | ✅ | Se llama con punto siempre |
| `AuthService.loginUser` | tradicional | ✅ | Igual |
| `AuthService.sendEmailValidationLink` | **arrow** | tradicional | Solo se llama `this.sendEmail…()`. La arrow no aporta nada y estorba en tests |
| `AuthService.validateEmail` | **arrow** | tradicional | Igual |
| `AuthController.registerUser/loginUser/validateEmail` | arrow | ✅ | Viajan solas en `routes.ts` |
| `AuthController.handleError` | **arrow** | `private static` | No toca `this`, todo entra por parámetro |

---

## 14. Apéndice: entidad, DTO y modelo

No son alternativas. **Se usan los tres a la vez**, cada uno cubriendo una frontera:

```
req.body  →  DTO (valida entrada)  →  Service  →  Model (persiste)
                                                     ↓
                                    Entity (dominio)  ←  doc de Mongo
                                        ↓
                                    toPublic() → res.json
```

| Pieza | Qué representa |
|---|---|
| **Modelo** (`UserModel`) | La forma de la **base de datos**. Habla mongoose. |
| **DTO** (`RegisterUserDTO`) | La forma de un **dato de entrada**, ya validado. Un mensaje: sin identidad ni comportamiento, muere en cuanto se usa. |
| **Entidad** (`UserEntity`) | El **concepto de negocio**. Tiene identidad (`id`), ciclo de vida y reglas que siempre se cumplen. |

### Qué define a una entidad

- **Identidad**: se distingue por su `id`, no por sus valores. Dos usuarios con el mismo nombre y email son distintos si tienen distinto id. (Contraste: un *value object* — un `Email`, un `Money` — se distingue por su valor y no tiene id.)
- **Ciclo de vida**: el mismo usuario cambia de nombre y de avatar, y sigue siendo el mismo usuario.
- **Invariantes**: cosas que siempre deben cumplirse. `fromObj` es justo eso.

### Para qué sirve de verdad

Es un **muro entre tu negocio y Mongoose**. Sin entidad, el documento de mongoose viaja desde el modelo hasta la respuesta HTTP: el controller y el service acaban dependiendo de `_id`, de `.toObject()`, de los tipos de mongoose. Cambias a Postgres → reescribes media app. Con entidad, solo reescribes `fromObj`.

### Cuándo merece la pena

| Señal | Qué hacer |
|---|---|
| Un solo consumidor, CRUD tonto, proyecto de dos semanas | Devuelve el doc. La entidad es ceremonia. |
| El dato sale a un cliente externo (API pública, móvil) | Entidad + `toPublic()`: tu respuesta es un **contrato**, no puede cambiar porque cambiaste un campo en Mongo. |
| Hay reglas que deben cumplirse siempre | Entidad: único sitio donde garantizas que un objeto inválido no exista. |
| Puedes cambiar de DB o tener varias fuentes | Entidad: el traductor es el punto único de cambio. |

El factor de fondo es el **coste de cambiar después**. La entidad es un seguro: pagas ceremonia hoy para no reescribir media app mañana. Si "mañana" no existe, el seguro no compensa.

### Matiz: modelo anémico

`UserEntity` hoy es casi solo estructura + validación. Una entidad "rica" también lleva **comportamiento de negocio**: `validateEmail()`, `isAdmin()`, `canAccess(x)`. Si toda la lógica vive en el service y la entidad solo guarda campos, eso se llama *modelo anémico*. Funciona perfectamente, pero es un contenedor de datos, no una entidad rica.

---

## Resumen en una línea

Una clase junta datos con las operaciones sobre esos datos; `this` es el hilo que las conecta; y arrow vs tradicional es solo la pregunta de si ese hilo sobrevive cuando la función sale de casa.
