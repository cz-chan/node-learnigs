import fs from "node:fs";
// en ESM el objeto `jest` NO se inyecta como global, hay que importarlo
import { jest } from "@jest/globals"; // para usar esto he necesitado "pnpm add -DE @jest/globals"
import {
	SaveFile,
	SaveFileOptions,
} from "../../../src/domain/useCases/save-file.useCase.ts";

describe("test on save file use case", () => {
	// como esto puede dar falsos positivos (ya se creo o existe) tiene sentido borrar el dir
	// y file después de la prueba. Ponemos el forece: true para poder ignorar si el dir no existe
	// beforeEach(() => {
	// 	fs.rmSync("outputsDir", { recursive: true });
	// });
	afterEach(() => {
		fs.rmSync("outputsDir", { recursive: true, force: true });
		fs.rmSync("custom-outputs", { recursive: true, force: true });
	});

	it("should save file with default values", () => {
		const file = new SaveFile();
		const defaultFilePath = `outputsDir/multiplication-table.txt`;
		const options = {
			fileContent: "test content",
		};
		const resutl = file.execute(options);

		const checkFile = fs.existsSync(defaultFilePath);
		const checkContent = fs.readFileSync(defaultFilePath, {
			encoding: "utf8",
		});
		expect(resutl).toBeTruthy();
		expect(checkFile).toBeTruthy();
		expect(checkContent).toContain(options.fileContent);
	});

	/**
	 * podemos hacer que borren de manera automática los paths que se están creando cunado se
	 * hagan los test o después de hacerlos.
	 *
	 * Necesitamos que el scope de las variables estén fuera de estas para hacer el forEach
	 */
	const customOptions: SaveFileOptions = {
		fileContent: "testing content!!",
		name: "custom-table-name",
		outputDir: "custom-outputs",
		encoding: "utf8", // este falla si no tengo el tipo SaveFileOptions porque no tendría el
		// tipo de dato que es el encoding (no es un string sino una const de un tipo concreto)
	};
	const customPathName =
		customOptions.outputDir! + "/" + customOptions.name! + ".txt";

	afterEach(() => {
		/**
		 * necesitos los ! porque al haberlos hecho opcionales aquí TS me dice que pueden no venir o
		 * ser undefined pero a su vez, los he añadido todos por defecto para que siempre lleguen
		 */
		const outputCustomFolderExist = fs.existsSync(customOptions.outputDir!);
		if (outputCustomFolderExist)
			fs.rmSync(customOptions.outputDir!, { recursive: true });
	});

	it("should save file with custom values", () => {
		const customFile = new SaveFile();
		const createCustomFile = customFile.execute(customOptions);

		expect(createCustomFile).toBeTruthy();

		const checkFile = fs.existsSync(customPathName);
		// console.log(checkFile);

		const checkContent = fs.readFileSync(customPathName, {
			encoding: customOptions.encoding, // el encoding es necesario pq no lo tiene por defecto en los test
		});
		// console.log(checkContent);

		expect(checkFile).toBeTruthy();
		expect(checkContent).toContain(customOptions.fileContent);
	});

	it("should return an error if file does not created", () => {
		// este test no funciona para hacer la comprobación del error, necesito un mock
		const customFile = new SaveFile();
		const options = {
			fileContent: "",
		};
		const file = customFile.execute(options);
		expect(!file).toBeFalsy();
	});

	it("should return false if directory could not be created", () => {
		const saveFile = new SaveFile();
		// necesito crear un spy para poder comprobar los errores
		const mkdirSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => {
			throw new Error("This is a custom error message from testing");
		});

		const result = saveFile.execute(customOptions);

		expect(result).toBeFalsy();
		mkdirSpy.mockRestore();
	});

	// El spy de mkdirSync persiste entre tests: modifica el módulo fs en memoria,
	// no un archivo. Si no lo deshago, el siguiente test también recibe el throw.
	//
	// clearAllMocks() NO sirve: solo borra el registro de llamadas, la
	// mockImplementation sigue puesta. Hay que usar spy.mockRestore() (o
	// jest.restoreAllMocks(), o `restoreMocks: true` en jest.config) que devuelve
	// la implementación original — eso sí es exclusivo de spyOn.
	it("should return false if file could not be created", () => {
		const saveFile = new SaveFile();
		// necesito crear un spy para poder comprobar los errores
		const writeFileSpy = jest
			.spyOn(fs, "writeFileSync")
			.mockImplementation(() => {
				throw new Error("This is a custom writing error message");
			});

		const result = saveFile.execute({ fileContent: "Hello" });

		expect(result).toBeFalsy();

		writeFileSpy.mockRestore();
	});

	// necesito estos 2 test (esto lo ha hecho claude):
	// it("should return false if directory could not be created", () => {
	// 	const mkdirSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => {
	// 		throw new Error("custom error message - mkdir");
	// 	});
	// 	const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

	// 	const result = new SaveFile().execute({ fileContent: "hola" });

	// 	expect(result).toBe(false);
	// 	expect(errorSpy).toHaveBeenCalled();

	// 	mkdirSpy.mockRestore();
	// 	errorSpy.mockRestore();
	// });
	// it("should return false if file could not be written", () => {
	// 	const writeSpy = jest.spyOn(fs, "writeFileSync").mockImplementation(() => {
	// 		throw new Error("custom error message - write");
	// 	});
	// 	const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

	// 	const result = new SaveFile().execute({ fileContent: "hola" });

	// 	expect(result).toBe(false);

	// 	writeSpy.mockRestore();
	// 	errorSpy.mockRestore();
	// });
});
