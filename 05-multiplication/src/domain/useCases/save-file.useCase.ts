// las buenas prácticas dicen que no debemos llamar a las importaciones de fs aquí
// pero para seguir el curso por ahora, se va a hacer
import fs from "node:fs";

export interface SaveFileUseCase {
	execute: (options: SaveFileOptions) => boolean;
}

export interface SaveFileOptions {
	fileContent: string;
	outputDir: string;
	name: string;
	encoding: BufferEncoding;
}

export class SaveFile implements SaveFileUseCase {
	/**
	 * el constructor debería tener la inyección de dependenias qeu sería el repo donde se
	 * va a guardar la info ≈ "repository: StorageRepository" que puede ser en el propio
	 * file system o en AWS, Azure ...
	 */
	constructor() {}

	execute({
		fileContent,
		name,
		outputDir,
		encoding,
	}: SaveFileOptions): boolean {
		try {
			fs.mkdirSync(outputDir, { recursive: true });

			const pathURL = `${outputDir}/${name}.txt`;

			fs.writeFileSync(pathURL, fileContent, encoding);
			console.log(`${name} created!`);

			return true;
		} catch (error) {
			console.error(error);
			return false;
		}
	}
}
