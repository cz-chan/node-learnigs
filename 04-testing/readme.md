# testing para el 02-bases

La librería a elegir es Jest y he aquí lo que hay que hacer para su config:

Documentación [oficial sobre Jest](https://jestjs.io/docs/getting-started)

1. Instalaciones de desarrollo (super test es útil para probar Express)

```
npm install -D jest @types/jest ts-jest supertest
```

```
pnpm add -D -E jest @types/jest ts-jest supertest
```

El `supertest`es para usar pruebas de integración en APIs REST. Para poder usar este supertest, también necesitaría instalar los types de supertest `pnpm add -D -E @types/supertest` y como es para Express, a su vez tb me haría falta instalar los types de Express `pnpm add -D -E @types/express `

2. Crear archivo de configuración de Jest

El siguiente comando está deprecado:

```
npx jest --init
```

El nuevo, según la [ducumentación](https://jestjs.io/docs/getting-started#generate-a-basic-configuration-file), es:

```
pnpm create jest
```

3. En el archivo **jest.config.js** configurar

```
preset: 'ts-jest',
testEnvironment: "jest-environment-node",

// Opcional - The paths to modules that run some code to configure or set up the testing environment before each test
// setupFiles: ['dotenv/config'],
```

4. Crear scripts en el **package.json**

```
"test": "jest",
"test:watch": "jest --watch",
"test:coverage": "jest --coverage",
```

## Más configuraciones

En este caso, como estoy haciendo los tests en un folder dintinto a donde se está ejecutando aquello que voy a probar, no tenía instalado ni `typescript` ni creado el archivo de `tsconfig.json` los cuales ambos son necesarios para poder hacer las pruebas con jest y que así coja los tipos.

Necesitaba hacer `pnpm add -D typescript@6 @types/node` y en este caso es 5, porque la versión de Jest actual (a 10/08/2026) es 29.4.12 y esta no soporta TypeScript 7 (la actual) y me dice que soporta entre typescript >=4.3 y <7. Por lo que la @6 me instala la última de la versión 6. Cuando Jest soporte esta 7, `pnpm add -D -E typescript@latest`

Y dentro del `tsconfig.json` son los mínimos setup que necesito apra que TS funcione. Le dice al compilador qué archivos compilar y con qué reglas.
