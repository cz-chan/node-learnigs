/**
 * For a detailed explanation regarding each configuration property, visit:
 * https://jestjs.io/docs/configuration
 *
 * Versión recortada del scaffold de `pnpx create-jest`: he dejado solo lo que se usa.
 * Las diferencias respecto al jest.config.ts del 05-multiplication están comentadas abajo
 * (moduleNameMapper y coveragePathIgnorePatterns); el resto es idéntico.
 */

import type { Config } from "jest";

const config: Config = {
	// Sin esto jest NO transforma TypeScript: intenta parsear el .ts como JS y peta con
	// "Cannot use import statement outside a module". Es el preset ESM porque este proyecto
	// es ESM ("type": "module" en package.json) -- en 04-testing, que es CommonJS, basta
	// con el preset normal "ts-jest".
	preset: "ts-jest/presets/default-esm",

	// jest decide ESM/CJS por extensión: .mjs y .js (con type:module) son ESM, el resto CJS.
	// Los .ts NO están en esa lista, hay que declararlos a mano.
	extensionsToTreatAsEsm: [".ts"],

	// >>> ESTO NO ESTÁ EN EL 05 <<<
	// Aquí los imports se escriben con la extensión real (`./log.entity.ts`) gracias a
	// "allowImportingTsExtensions" + "rewriteRelativeImportExtensions" del tsconfig. El segundo
	// flag actúa AL EMITIR: ts-jest transpila cada test/módulo y reescribe esos ".ts" a ".js",
	// así que el código que jest acaba ejecutando pide "./log.entity.js" -- un archivo que no
	// existe en disco. Este mapper le quita la extensión al import relativo y deja que el
	// resolver de jest encuentre el .ts real vía moduleFileExtensions.
	// Cubre también los imports que aún están escritos a mano con ".js"
	// (p. ej. check-service.use-case.ts), así que vale para los dos estilos mezclados.
	// Ojo: si algún día entra un .js de verdad en src/, este mapper lo resolvería igual, pero
	// preferiría el .ts si existiera uno con el mismo nombre.
	moduleNameMapper: {
		"^(\\.{1,2}/.*)\\.js$": "$1",
	},

	// Carga .env.test en cada worker antes de los tests (ver test/setup-env.ts).
	setupFiles: ["<rootDir>/test/setup-env.ts"],

	// Indicates whether the coverage information should be collected while executing the test
	collectCoverage: true,

	// The directory where Jest should output its coverage files
	coverageDirectory: "coverage",

	// Indicates which provider should be used to instrument code for coverage
	coverageProvider: "v8",

	// >>> ESTO NO ESTÁ EN EL 05 <<<
	// generated/prisma/ es código que escribe `prisma generate`, no código mío: entra en el
	// grafo de módulos porque app.ts lo importa, pero medir su cobertura no dice nada y encima
	// hunde el porcentaje total.
	coveragePathIgnorePatterns: ["/node_modules/", "/generated/"],
};

export default config;
