import yargs from "yargs";
import { hideBin } from "yargs/helpers";

// las codificaciones que node acepta en fs.writeFileSync
const ENCODINGS = [
	"ascii",
	"utf8",
	"utf-8",
	"utf16le",
	"ucs2",
	"ucs-2",
	"base64",
	"base64url",
	"latin1",
	"binary",
	"hex",
] as const satisfies readonly BufferEncoding[];

/**
 * hideBin() es básicamente process.argv.slice(2): quita el binario de node y la ruta
 * del script, dejando SOLO lo que el usuario escribe en la CLI.
 *
 * process.argv -> ['/usr/bin/node', '/ruta/app.js', '-b', '5', '-s']
 * hideBin(...) -> ['-b', '5', '-s']
 *
 * Si le pasas el array a mano (yargs(process.argv)) yargs NO recorta nada y mete
 * 'node' + la ruta del script dentro de argv._ como posicionales basura.
 */
export const yarg = yargs(hideBin(process.argv))
	.option("b", {
		/**
		 * la 'b' o cualquier cosa que pongas como option al inicio, serán las banderas que se puedan
		 * enviar a través de la CLI cuando se invoquen los comandos
		 */
		alias: "base",
		type: "number",
		demandOption: true, // esto la hace obligatoria pero por defecto todos son opcionales aka false
		describe: "Multiplication table base",
	})
	.option("l", {
		// esta option no es obligatoria
		alias: "limit",
		type: "number",
		/* 
		si no la hace obligatoria podemos ponerle por defecto un valor o no ponerle nada y después, en la función create-table, pasarle el valor por defecto si el usuario no le pasa nada
		*/
		default: 10,
		describe: "Multiplication table limit",
	})
	.option("s", {
		alias: "show",
		type: "boolean",
		// si por defecto es false, cualquiera que sea la option, con el mero hecho de aparecer
		// el shortcute, en este caso sería el '-s' ya pasaría a estar en true y por ende, mostrarse.
		// Sino, no se muestra.
		demandOption: false,
		describe: "Show multiplication table",
	})
	.option("n", {
		alias: "name",
		type: "string",
		default: "multiplication-table",
		describe: "File name",
	})
	.option("o", {
		alias: "outputDir",
		type: "string",
		default: "outputsDir",
		describe: "Folder file destination",
	})
	.option("d", {
		alias: "description",
		type: "string",
		// demandOption: false,
		// default: undefined, //undefined por si le pones el ? en la interface que no te de error
		describe: "Description of the file",
	})
	/* 
	no está implementada pero puede ser una opción pero por ahora no tiene sentido pq necesitaría otros casos de uso para convertir el file en un .md con una tabla o un .csv o un .json. Cada uno tendría un useCase distinto
	*/
	.option("e", {
		alias: "extension",
		type: "string",
		default: ".txt",
		describe: "The extension that file will have.",
	})
	.option("c", {
		alias: "encoding",
		type: "string",
		// demandOption: false, // esto no haría nada pq el default sobreescribe y lo pasa a true
		default: "utf8" as BufferEncoding,
		// yargs valida solo: si no está en la lista, imprime el error + ayuda y sale
		choices: ENCODINGS,
		describe: "Select the codification character",
	})
	// necesitamos un check para hacer algunas validaciones (por ejemplo, base como mínimo 1)
	.check(
		(
			argv, // son aquellas opciones que tú estas creando
			options, // estas son las opciones que tiene todo el objeto que estás creando incluyendo las custom
		) => {
			if (argv.b < 0 || typeof argv.b !== "number") {
				throw "The base must be greater than 0 and a nunmber";
			}

			return true;
		},
	)
	/**
	 * parseSync() devuelve el objeto argv YA resuelto (no una promesa), así que quien
	 * importe `yarg` puede destructurarlo directamente sin await.
	 *
	 * parseAsync() devuelve siempre Promise<argv> y obligaría a un top-level await aquí
	 * (o a un await en cada importador). Solo hace falta si algún check/coerce/middleware
	 * o handler de comando es asíncrono. El .check() de arriba es síncrono -> parseSync.
	 *
	 * Ojo: parseSync() lanza error si detecta que algo de la cadena devolvió una promesa.
	 */
	.parseSync();
