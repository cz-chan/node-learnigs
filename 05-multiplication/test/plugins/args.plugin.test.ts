import { jest } from "@jest/globals";
import { yarg } from "../../src/config/plugins/yargs.plugin.ts";
import fs from "node:fs";

// import { yarg } from "../../src/config/plugins/yargs.plugin.ts";

const runCommand = async (args: string[]) => {
	/**
	 * con esto lo que hago es añadir a los argv que hay por defecto, los nuevos args que yo
	 * he creado con yarg
	 */
	process.argv = [...process.argv, ...args];
	const { yarg } = await import("../../src/config/plugins/yargs.plugin.ts"); // import dinámico

	return yarg;
};

describe("tesing args.plugin", () => {
	// para el reseteo de los args ya que cada prueba puede pasar elementos de esta a la siguiente
	const originalArgv = process.argv;
	beforeEach(() => {
		process.argv = originalArgv;
		jest.resetModules(); // necesito importar el jest del @jest/global
	});

	it("should return default values", async () => {
		// con esto ya le estoy pasando los parámetros que yo tengo
		// es decir, le estoy añadiendo los nuevos (en mi caso, los customs)
		// runCommand(["-b", "6"]);
		// console.log(process.argv);

		const yarg = await runCommand(["-b", "20"]); // el único obligario que tengo que pasar

		expect(yarg).toEqual(
			expect.objectContaining({
				// como mínimo debe contener mis valores por defecto y aquello que to le paso como
				//  -b por ejemplo o cualquira que sea el ejemplo
				b: 20,
				c: "utf8",
				e: ".txt",
				l: 10,
				n: "multiplication-table",
				o: "outputsDir",
			}),
		);
	});

	it("should return config with custom values", async () => {
		const customValues = {
			"-b": "10",
			"-c": "utf8",
			"-e": ".md",
			"-s": "true",
			"-n": "custom_name",
			"-o": "custom/output/dir",
		};
		// console.log(Object.entries(customValues).flat());

		const customArgv = await runCommand(Object.entries(customValues).flat());
		// console.log(customArgv);

		/* 
			esto no se puede pribar aquí, ya que esto sería lo misimo que el 
			save-file y create-table que ya han sido probadas. aquí solo buscamos 
			probar que se están pasando los argumentos. de la otra manera sería una 
			prueba de intergación completa
			expect(customArgv.b.toString()).toBe(customValues["-b"]);
			const dirName = customValues["-o"];
			const writeFoledr = fs.mkdirSync(customArgv.o, { recursive: true });
		*/
		expect(customArgv).toEqual(
			expect.objectContaining({
				b: 10, // yargs castea a number
				c: "utf8",
				e: ".md",
				s: true, // type: boolean -> "true" pasa a boolean
				n: "custom_name",
				o: "custom/output/dir",
				l: 10, // default, no lo pasas
			}),
		);
	});
});
