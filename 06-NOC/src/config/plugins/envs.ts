import { loadEnvFile } from "node:process";

/**
 * Necesitamos este archivo cuando trabajemos con variables de entorno (.env) porque nos
 * resuelve varios problemas que a la larga nos podrían pasar si hacemos los imports
 * con: `import { loadEnvFile } from "node:process"; loadEnvFile();` porque:
 *
 *
 * 1. en ESM los imports NO son perezosos: se ejecutan enteros ANTES de la primera línea del
 * cuerpo del módulo que los importa, aunque el import esté escrito más abajo. Por eso llamar a
 * loadEnvFile() en el cuerpo de app.ts es tarde: los módulos importados ya se han evaluado con
 * process.env vacío. Metiendo la carga aquí, en el primer módulo que se evalúa, cualquier otro
 * módulo puede leer process.env en su top-level sin encontrárselo vacío
 *
 * 2. con este archivo podemos hacer las validaciones de tipos de las variables de entorno ya que
 * en un .env TODO es string: PORT=3000 llega como "3000", y TS tipa process.env.X como
 * `string | undefined` siempre. Aquí conviertes y validas una sola vez (Number, Regex de email...)
 * y el resto de la app recibe ya un number o un string de verdad
 *
 * 3. validamos de un único vistazo que las variables de entorno estén creadas (indistintamente de
 * si han mirado o no el .env.template) y sino, pega el error que le has configurado. Además pasa
 * al arrancar (fail-fast), no minutos después dentro de un cron con un undefined viajando
 *
 * 4. el `as const` del final marca las propiedades como readonly, así TS impide que nadie las
 * reasigne (solo en compilación: no es un Object.freeze)
 *
 *
 * ¿POR QUÉ ESTE ARCHIVO SE EJECUTA ANTES QUE app.ts, SI app.ts ES EL PUNTO DE ENTRADA Y POR QUÉ
 * LA IMPORTANCIA DE ESTE ARCHIVO?
 *
 * Hay que separar "leer" de "ejecutar". Node primero lee app.ts para descubrir sus imports, va a
 * por esos archivos, lee los suyos, y así hasta tener el grafo entero de módulos; hasta aquí no
 * ha ejecutado ni una línea. Después los evalúa de dentro hacia fuera (depth-first post-order):
 * primero las dependencias y el cuerpo del que las importa al final, porque un módulo no puede
 * correr hasta que los exports que necesita existan. Resultado: app.ts es el primero en leerse y
 * el último en ejecutarse. El orden real aquí es
 *
 *     node:process -> config/envs.ts -> (deps de server.ts) -> presentation/server.ts -> app.ts
 *
 * Entre imports hermanos manda el orden en que están escritos, así que el import de envs debe ir
 * arriba del todo en app.ts. Lo definitivo es que sea el propio server.ts quien importe envs: al
 * ser dependencia suya se evalúa antes por construcción, se escriban los imports como se escriban.
 *
 *
 * ADEMÁS, SE LEE TODO UNA SOLA VEZ
 *
 * Un módulo ESM se evalúa una única vez por proceso y queda cacheado: el primero que lo importe
 * paga la ejecución completa y el resto recibe ya el objeto construido (es un singleton). Al
 * evaluarse el `export const envs` de abajo se ejecutan de golpe todos los getNumber/getString,
 * o sea que las variables se leen y validan TODAS aunque en ese momento solo hiciera falta una.
 * Importarlo luego en veinte archivos no vuelve a leer el .env ni revalida nada, y es justo lo
 * que hace posible el fail-fast del punto 3: si falta una variable, revienta al arrancar y no la
 * primera vez que alguien la use.
 *
 */

try {
	loadEnvFile();
} catch {
	// no hay .env: seguimos con las variables ya presentes en el entorno
	console.log("Error en el loadEnvFile");
}

/**
 * En un .env TODO es texto: no hay forma de escribir un número, PORT=3000 llega siempre como
 * "3000". Estas funciones get... son la frontera donde ese texto se convierte en datos tipados,
 * y cada una hace lo mismo en cuatro pasos: leer el crudo de process.env, comprobar que existe,
 * convertirlo al tipo que toca y validar el resultado. Se componen entre ellas (getNumber empieza
 * llamando a getString) para no repetir la comprobación de presencia.
 *
 * El tipo no se "crea" aquí: se declara en la firma (: number, : string) y TypeScript se lo cree
 * sin ejecutar nada. Por eso la validación del cuerpo es imprescindible: es lo que hace que esa
 * promesa sea cierta en runtime y no acabe circulando un NaN con la etiqueta de number.
 *
 * Y ojo, el objetivo NO es evitar que la app reviente: es justo lo contrario. Si un valor no
 * cuadra queremos que reviente, pero al arrancar y diciendo exactamente qué variable falla, en
 * vez de tarde y en cualquier otro sitio con un undefined que ya no sabes de dónde salió.
 *
 * La creación de los gets...podría ser sustituida por: https://www.npmjs.com/package/env-var
 * que justamente hace esto mismo
 */

function getString(key: string): string {
	const value = process.env[key];
	// comprobación explícita: un `!value` también rechazaría el string "0",
	// que es un valor perfectamente válido para futuras variables
	if (value === undefined || value === "")
		throw new Error(`Missing env variable: ${key}`);
	return value;
}

export function getNumber(key: string): number {
	const raw = getString(key);
	const value = Number(raw);
	// Number() es todo-o-nada: "3000abc" da NaN. parseInt() devolvería 3000
	// tragándose la basura, por eso aquí no sirve
	if (Number.isNaN(value))
		throw new Error(
			`Environment variable ${key} must be a number, got "${raw}"`,
		);
	return value;
}

function getPort(key: string): number {
	const value = getNumber(key);
	// isNaN no basta para un puerto: -1, 3.7 e Infinity lo pasarían
	if (!Number.isInteger(value) || value < 0 || value > 65535)
		throw new Error(
			`Environment variable ${key} must be a valid port (0-65535), got "${value}"`,
		);
	return value;
}

export function getEmail(key: string): string {
	const validateEmailWithRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/gi;
	const value = getString(key);
	if (!validateEmailWithRegex.test(value))
		throw new Error(
			`Environment variable ${key} must be a valid email, got "${value}"`,
		);
	return value;
}

export function getPassword(key: string): string {
	const value = getString(key);
	if (value.length < 16) {
		throw new Error("Password must contain at least 16 characters");
	}

	return value;
}

export const envs = {
	PORT: getPort("PORT"),
	MAILER_EMAIL: getEmail("MAILER_EMAIL"),
	MAILER_EMAIL_KEY: getPassword("MAILER_EMAIL_KEY"),
	MAILER_SERVICE: getString("MAILER_SERVICE"),

	// mongodb
	MONGO_URL: getString("MONGO_URL"),
	MONGO_DB_NAME: getString("MONGO_DB_NAME"),
	MONGO_USER: getString("MONGO_USER"),
	MONGO_PASS: getString("MONGO_PASS"),

	// prisma
	POSTGRES_URL: getString("POSTGRES_URL"),
} as const;
