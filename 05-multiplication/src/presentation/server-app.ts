/**
 * este archivo sirve para mantener estructurado la lógica del servidor y
 * como se interactua con el
 */

import { CreateTable } from "../domain/useCases/create-table.useCase.ts";
import { SaveFile } from "../domain/useCases/save-file.useCase.ts";

export interface RunOptions {
	baseTable: number;
	limitTable: number;
	showTable?: boolean;
	name: string;
	outputDir: string;
	descriptionTable?: string | undefined;
	encoding: BufferEncoding;
	/**
	 * solo es útil se sean opcionales el showTable y el descriptionTable aunque los demás vengan
	 * por defecto gracias al yargs.plugin
	 *
	 * El show table es una bandera que se pude mandar para hacer un log, y el descriptionTable es
	 * simplemente un string que puede o no pasarse pero el problma de los demás, es que son
	 * necesarios para que el script y función funcionen como se debe por lo que siempre van a llegar.
	 *
	 * Pero llegan no porque el usuario los pase (excepto el baseTable, es el único que tiene que
	 * pasar sí o sí) sino pq los estoy creando yo por defecto en el yargs.plugin. Por que es cierto
	 * puede pasarme un directorio donde quiere crearlo o no pero si es necesario para mí que se cree
	 * en algún lugar del repo al igual que tenga algún tipo de nombre por el que ser guardado. Yo le
	 * doy uno por defecto y se sobreescribe si ya existe dicho file
	 */
}

export class ServerApp {
	static async run({
		baseTable,
		limitTable,
		showTable,
		descriptionTable,
		encoding,
		name,
		outputDir,
	}: RunOptions) {
		console.log("Server running...");

		const table = new CreateTable().execute({
			baseTable,
			limitTable,
			descriptionTable,
		});

		const wasCreated = new SaveFile().execute({
			fileContent: table,
			outputDir,
			encoding,
			name,
			/**
			 * ¿por qué el directorio se crea en la raíz del proyecto y no junto a este archivo?
			 *
			 * el directorio siempre se va a crear en el root del proyecto porque
			 * "outputsDir" es una ruta RELATIVA y Node las resuelve contra process.cwd()
			 * (el directorio desde el que se lanza el proceso), NO contra la ubicación del app.ts.
			 *
			 * - `node src/app.ts` desde la raíz  -> cwd = raíz     -> ./outputsDir en la raíz
			 * - `cd src && node app.ts`          -> cwd = /src     -> ./outputsDir dentro de src
			 *
			 * el código no sabe "dónde vive", solo dónde se está ejecutando.
			 *
			 * si se quisiera anclar a la ubicación del módulo habría que ser explícito:
			 * 	path.resolve(import.meta.dirname, outputDir) __dirname en CommonJS
			 * pero al compilar apuntaría a dist/... y no a src/, así que para archivos
			 * generados en runtime lo correcto es dejarlo relativo al cwd (y gitignorearlo).
			 */
		});

		if (showTable) console.log(table);

		wasCreated
			? console.log("File Created!")
			: console.error("File not created");
	}
}
