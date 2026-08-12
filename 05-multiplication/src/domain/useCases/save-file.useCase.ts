// las buenas prácticas dicen que no debemos llamar a las importaciones de fs aquí
// pero para seguir el curso por ahora, se va a hacer
import fs from "node:fs";

export interface SaveFileUseCase {
	execute: (options: SaveFileOptions) => boolean;
}

export interface SaveFileOptions {
	fileContent: string;
	outputDir?: string;
	name?: string;
	encoding?: BufferEncoding;
}

export class SaveFile implements SaveFileUseCase {
	/**
	 * el constructor debería tener la inyección de dependenias qeu sería el repo donde se
	 * va a guardar la info ≈ "repository: StorageRepository" que puede ser en el propio
	 * file system o en AWS, Azure ...
	 */
	constructor() {}

	execute({
		// le tengo que dar un default value a los que son optional (?) para que los test pasen
		// aunque sean el mismo nombre / valor que tengan en el yargs.plugin que será el
		// que de verdad tomen por defecto. Aunque en los tests, si no les paso ningún dato me devuelve
		// el nombre del archivo/directorio/encoding como undefined
		fileContent,
		name = "multiplication-table",
		outputDir = "outputsDir",
		encoding = "utf8",
	}: SaveFileOptions): boolean {
		try {
			fs.mkdirSync(outputDir, { recursive: true });

			const pathURL = `${outputDir}/${name}.txt`;

			fs.writeFileSync(pathURL, fileContent, encoding);
			// console.log(`${name} created!`);

			return true;
		} catch (error) {
			// console.error(error); // lo comento para que en los tests no haya más ruido pero esto con winston podría ir a un *.log
			return false;
		}
	}
}
