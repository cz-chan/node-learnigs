# intro de la sección

```txt
Comando para la copia del proyecto:

1. Clonar el archivo .env.template y reconmbrarlo a .env
2. Configurar las variables de entorno
3. Ejecutar el comando `pnpm install`
4. Levantar las bases de datos con `docker compose up -d`
5. Ejecutar el comando `pnpx prisma migrate dev` para generar las migraciones
6. pnpm dev
```

La arquitectura que vamos a usar es laClean Architecture + Repository Pattern a través de: Entities, Use Cases, Presenters y Data Bases.

Una arquitectura limpia no deberí a afectar a:

- cambios de bases de daros
- cambios en el motor de correos
- añadir o eliminar tareas
- podemos trabajar con distintos orígenes de datos

Para que estoy se lleve a cabo necesitas crear más directorios de la cuenta para tener el código bien organizado

Esta app de NOC suele ser útil en todos los lugares donde hayan servicios que necesiten estar corriendo 24/7 sin errores. Se colocan pantallas enormes observando estos NOCs y mientras todo está ok, los servicios corren y se puede ver qué está corriendo pero cuando algo falla, la pantalla se vuelve roja y advierte a todos aquellos que la vean que algo está yendo mal.

## instalaciones

- [https://gist.github.com/Klerith/3ba17e86dc4fabd8301a59699b9ffc0b](https://gist.github.com/Klerith/3ba17e86dc4fabd8301a59699b9ffc0b)
- [https://www.npmjs.com/package/cron](https://www.npmjs.com/package/cron): para hacer tareas programáticas con la sintaxis de Cron
- [https://www.npmjs.com/package/json-server](https://www.npmjs.com/package/json-server): es un buen servicio para hacer pruebas de APIs (está en el 07-json-server)
- ORM: [https://www.prisma.io/](https://www.prisma.io/)
- Jest para testing. Ojo `pnpx jest --init` está obsoleto, ahora es `pnpx create-jest`

### Uso de paquetes para Docker

- [https://hub.docker.com/\_/postgres](https://hub.docker.com/_/postgres)
- [https://hub.docker.com/\_/mongo](https://hub.docker.com/_/mongo)

## estrtuctura del proyecto

Este proyecto va a seguir las "directrices" de clean code y el [repository pattern](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design#the-repository-pattern)

Todo lo que está dentro de la carpeta `presentation` es aquello que va a estar cara al usuario (incluido las crons)

```
src/
├── app.ts                  punto de entrada, arranca el Server
├── domain/                 el QUÉ (reglas + contratos, sin implementar)
│   ├── entities/           log.entity.ts
│   ├── dataSource/         log.datasource.ts     (abstract)
│   ├── repository/         log.repository.ts     (abstract)
│   └── useCases/           check-service.use-case.ts
├── infrastructure/         el CÓMO (implementaciones concretas)
│   └── dataSources/        file-system.dataSource.ts
└── presentation/           el arranque y lo que ve el usuario
    ├── server.ts
    └── cron/               cron-service.ts
```

La regla que lo explica todo: **las dependencias apuntan siempre hacia dentro**. `presentation` conoce a `infrastructure`; `infrastructure` conoce a `domain`; **`domain` no conoce a nadie**. Por eso el dominio no tiene / tendrá ni un solo import de mongoose, fs o express. Y **siempre** debe seguirse esta ley.

- **DOMAIN**: es todo lo que rige el dominio de la empresa: cómo funciona y qué tipo de dato vamos a tener. Todas las reglas de negocio pero sin las implementaciones (excepto entity). Aquí es donde están las reglas que rigen todo.
  - **entities**: la forma neutral del dato dentro de la app (`LogEntity`). No es el documento de Mongo ni la línea del `.log`; cada datasource traduce su formato → entidad. Es la única carpeta del dominio con implementación real, porque una clase de datos no depende de nada externo.
  - **dataSource**: el **contrato** de los orígenes de datos (filesystem, Mongo, Postgres...). Es una clase `abstract`: define los métodos, no los implementa. Es la capa que más crece — cada origen nuevo es una implementación nueva.
  - **repository**: el **contrato que consume el resto de la app**. Los casos de uso solo conocen el repository, nunca un datasource. Su implementación no sabe guardar nada: recibe un datasource por constructor y le delega. Gracias a eso cambiar de base de datos es una sola línea.
  - **useCases**: código especializado en **una única tarea** (`CheckService` → comprueba que una URL responde). Reciben sus dependencias por constructor (inyección) y devuelven datos del dominio.
- **INFRASTRUCTURE**: las **implementaciones concretas** de los contratos del dominio. Aquí sí vive el código "sucio": `fs.writeFileSync`, drivers de base de datos, llamadas a APIs externas. `FileSystemDatasource extends LogDatasource` es exactamente eso: cumplir el contrato usando ficheros. Si mañana entra Mongo, se añade otro fichero aquí y el dominio no se toca.
- **PRESENTATION**: el punto de entrada y todo lo que "dispara" la aplicación: el `Server`, los cron jobs, y —si hubiera— rutas HTTP o CLI. Es donde se **ensamblan** las piezas (se decide qué datasource concreto se le inyecta al repository) y desde donde se invocan los casos de uso.

---

## desviaciones respecto al gist del curso

El gist usa **CommonJS + ts-node-dev**. Este proyecto va con **ESM + tsx**. Anotaciones de por qué y qué implica.

### Por qué no ts-node-dev

Con `"type": "module"` en el package.json, `tsnd` peta:

```
Error: Must use import to load ES Module: .../src/app.ts
```

ts-node-dev solo funciona en CommonJS (carga los `.ts` con `require()`) y lleva años sin mantenimiento. El gist no da problemas porque `tsc --init` genera CommonJS y él no pone `"type": "module"`.

Sustituido por `tsx`:

```json
"dev": "tsx watch --clear-screen src/app.ts",
"typecheck": "tsc --noEmit"
```

`tsx watch` cubre lo mismo que `--respawn --clear`, es más rápido y no tiene las limitaciones de sintaxis del type-stripping nativo de Node (`enum`, parameter properties, decoradores).

### Cosas a tener en cuenta al seguir los vídeos

1. **Imports con extensión.** En ESM hay que escribir `from './domain/x.js'` — apuntando al `.js` aunque el fichero sea `.ts`. En los vídeos aparece sin extensión (CommonJS lo permite). Es la diferencia que más aparece.
2. **No existen `__dirname` ni `require`.** Usar `import.meta.dirname` (Node ≥20.11) para rutas de ficheros (logs, `fs.writeFileSync`).
3. **tsx no valida tipos**, solo los borra. El editor sí avisa; para comprobar en terminal, `pnpm typecheck`. `build` y `start` sí pasan por `tsc`.
4. **tsconfig más estricto que el del curso.** Están activos `exactOptionalPropertyTypes` y `noUncheckedIndexedAccess`, que no salen en el `tsc --init` del gist. Aparecerán errores que en el vídeo no hay (p. ej. `array[0]` es `T | undefined`). Es más correcto; si molesta, se desactivan.
5. **Si en algún momento entra TypeORM** (decoradores): quitar `verbatimModuleSyntax`, porque borra los `import type` y deja vacía la metadata de `emitDecoratorMetadata`.

### Mongo con volumen nombrado, no bind mount

El gist monta los datos de Mongo en una carpeta del proyecto (`./mongo:/data/db`). En macOS eso hace que el contenedor entre en un bucle de reinicios:

```
/data/db/WiredTiger.wt: handle-open: open  →  "Operation not permitted"
Failed to start up WiredTiger under any compatibility version
```

WiredTiger necesita un lock exclusivo sobre sus ficheros al arrancar, y una carpeta de macOS vista desde el contenedor (VirtioFS) no soporta esa operación. Mongo aborta antes que arriesgarse a corromper datos, `restart: always` lo revive y vuelve a morir. No son permisos ni la versión de la imagen: con `chmod -R a+rwX` y con `mongo:7` / `mongo:8` falla igual.

La solución es guardar los datos **dentro** de Docker, sobre ext4 real:

```yaml
mongo-db:
  volumes:
    - mongo-data:/data/db # sin ./ → volumen nombrado, no ruta del host

volumes:
  mongo-data:
```

Docker decide por el primer carácter: si empieza por `./` o `/` es una ruta del host (bind mount); si no, es un volumen que gestiona él. Postgres sí funciona con bind mount porque su almacenamiento no depende de ese locking.

Persiste igual entre `down` y `up`; solo lo borra `docker compose down -v`. Para inspeccionar los datos, `docker compose exec mongo-db mongosh` o Compass contra `localhost:27017`.

### Notas de pnpm

- `pnpm-workspace.yaml` con `onlyBuiltDependencies: [esbuild]`. pnpm bloquea por defecto los scripts de instalación de las dependencias (protección contra supply chain) y esbuild —que usa tsx por debajo— necesita el suyo para dejar listo su binario nativo. En pnpm 11 esta config **ya no se lee desde package.json**, va en este fichero.
- El bloque `devEngines.packageManager` con `onFail: "download"` obliga a usar pnpm 11.21.0 y se descarga esa versión si la que corre no coincide. Si alguna terminal resuelve otro pnpm del PATH, aparece la descarga de `pnpm-11.21.0.tgz`. Se arregla dejando una sola instalación de pnpm en el sistema.
