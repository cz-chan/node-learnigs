# intro de la sección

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

## estrtuctura del proyecto

Este proyecto va a seguir las "directrices" de clean code y el [repository pattern](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design#the-repository-pattern)

Todo lo que está dentro de la carpeta `presentation` es aquello que va a estar cara al usuario (incluido las crons)

- **DOMAIN**: es todo lo que rige el dominio de la empresa. cómo funciona, qué tipo de dato vamos a tener. Todas las reglas de negocio pero sin las implementaciones (excepto entity)
- **dataSources**: va a contener los orígenes de los datos, por ejemplo, algún tipo de origen de base de datos (postgresql, o filesysten, mongo...)
- **repository**: cómo se va a llamar a los dataSources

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

### Notas de pnpm

- `pnpm-workspace.yaml` con `onlyBuiltDependencies: [esbuild]`. pnpm bloquea por defecto los scripts de instalación de las dependencias (protección contra supply chain) y esbuild —que usa tsx por debajo— necesita el suyo para dejar listo su binario nativo. En pnpm 11 esta config **ya no se lee desde package.json**, va en este fichero.
- El bloque `devEngines.packageManager` con `onFail: "download"` obliga a usar pnpm 11.21.0 y se descarga esa versión si la que corre no coincide. Si alguna terminal resuelve otro pnpm del PATH, aparece la descarga de `pnpm-11.21.0.tgz`. Se arregla dejando una sola instalación de pnpm en el sistema.
