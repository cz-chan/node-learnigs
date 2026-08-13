import { jest } from "@jest/globals";
import type { RunOptions } from "../src/presentation/server-app.ts";

describe("src/app.ts", () => {
	const originalArgv = process.argv;

	/**
	 * app.ts es un módulo con efecto secundario: al importarlo se ejecuta la IIFE
	 * y llama a ServerApp.run(). Por eso el test NO puede importarlo arriba con un
	 * import estático, hay que hacerlo dentro del test, DESPUÉS de:
	 *   1. dejar en process.argv los flags que queremos simular
	 *      (yargs.plugin.ts hace parseSync() en el momento en que se importa)
	 *   2. sustituir ServerApp.run por un mock
	 */
	const loadApp = async (argv: string[]) => {
		process.argv = ["node", "app.ts", ...argv];

		// tira el registro de módulos: obliga a que yargs.plugin vuelva a parsear
		// el nuevo process.argv y a que app.ts se vuelva a ejecutar en cada test
		jest.resetModules();

		// tiene que ser import dinámico y posterior al resetModules para que sea
		// la MISMA instancia del módulo que va a importar app.ts
		const { ServerApp } = await import("../src/presentation/server-app.ts"); // import dinámico
		const serverRunMock = jest.fn<(options: RunOptions) => Promise<void>>();
		ServerApp.run = serverRunMock;

		await import("../src/app.ts");

		return serverRunMock;
	};

	afterEach(() => {
		process.argv = originalArgv;
	});

	it("should call ServerApp.run with default values", async () => {
		const serverRunMock = await loadApp(["-b", "5"]);

		expect(serverRunMock).toHaveBeenCalledTimes(1);
		expect(serverRunMock).toHaveBeenCalledWith({
			baseTable: 5,
			limitTable: 10,
			showTable: false,
			descriptionTable: undefined,
			encoding: "utf8",
			name: "multiplication-table",
			outputDir: "outputsDir",
		});
	});

	it("should call ServerApp.run with custom values", async () => {
		const serverRunMock = await loadApp([
			"-b",
			"8",
			"-l",
			"20",
			"-s",
			"-d",
			"custom description",
			"-c",
			"hex",
			"-n",
			"custom-name",
			"-o",
			"custom-dir",
		]);

		expect(serverRunMock).toHaveBeenCalledTimes(1);
		expect(serverRunMock).toHaveBeenCalledWith({
			baseTable: 8,
			limitTable: 20,
			showTable: true,
			descriptionTable: "custom description",
			encoding: "hex",
			name: "custom-name",
			outputDir: "custom-dir",
		});
	});
});
