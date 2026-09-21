# readme

## cómo se ha inicializado el proyecto (en TypeScript, TS)

[TypeScript](https://www.typescriptlang.org/)

1. `pnpm add -E -D typescript@6 @types-node`. La @6 porque la versión 7 aún no es estable en node o no está del todo compatible
2. `pnpm exec tsx --init`. Crea e inicializa el tsconfig.json
3. Añade al tsconfig:
   1. `"exclude": ["node_modules","dist" ], "include": ["src/**/*.ts"],`,
   2. `"allowImportingTsExtensions": true, "rewriteRelativeImportExtensions": true,`: Ambas siempre van juntas y lo que le dice a TS es que puede/debe traer los importos siempre con el .ts aunque node solo ejecute en runtime .js ya que tb tienes el `"module": "nodenext",`
   3. `"erasableSyntaxOnly": true,`: Prohíbe la sintaxis TS que NO se puede borrar sin generar código, por ejemplo: parameter properties (constructor(public readonly x: string)), enum, namespace con código dentro y decoradores.

   Si quieres saber más ve a 09.3-upload-files/tsconfig.json. Para hacer la build, necesitas un tsconfig.json distinto porque para dev y con `node --watch...` quiero poder ver los .test.ts, seed.ts o .spec.ts mientras que en dist solo me interesa lo que está en src/ y que vaya a ser ejecutable

4. Añades al package.json la nueva forma de importar paquetes en Node: `"types": "module",`
5. Añades a los scripts:
   1. `"dev": "node --watch src/app.ts",`
   2. `"build": "rimraf ./dist && tsc -p tsconfig.build.json",`: rimraf es para borrar directorios si no los quieres pero tb puedes hacerlo a mano o usar bash.
   3. `"start": "pnpm build && node dist/app.js"`
6. Levantas ngrok con `ngrok http 3000` para que pueda hacer las actions ya que así está configurado (mi proyecto)

## qué es esto

Este es un proyecto para crear webhooks con github y con canal de discord.
