import { jest } from "@jest/globals";
import { ServerApp, RunOptions } from "../../src/presentation/server-app.ts";
import { CreateTable } from "../../src/domain/useCases/create-table.useCase.ts";
import { SaveFile } from "../../src/domain/useCases/save-file.useCase.ts";

describe("test in server-app-ts", () => {
	const initOptions: RunOptions = {
		baseTable: 5,
		limitTable: 10,
		descriptionTable: "description",
		showTable: true,
		encoding: "utf8",
		name: "file_name_custom",
		outputDir: "output/custom/dir/one",
	};

	// devuelve los spies a su implementación original tras cada test
	// (esto no era posible cuando machacaba directamente CreateTable.prototype.execute)
	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("should create ServerApp instance", () => {
		const serverApp = new ServerApp();

		expect(serverApp).toBeInstanceOf(ServerApp);

		// esta prueba puedo hacerla pq .run es un método estático
		expect(typeof ServerApp.run).toBe("function");
	});

	// prueba de intergación: ejecuta la función a ver qué pasa
	it("should run ServerApp with options", () => {
		const logSpy = jest.spyOn(console, "log");
		const serverRunning = "Server running...";
		const fileCreatedLog = "File Created!";

		// como los casos de uso están pribados, podemos colocar spys sobre los .executes
		// el prototype tiene el métdoo
		const createTableSpy = jest.spyOn(CreateTable.prototype, "execute");
		const saveFileSpy = jest.spyOn(SaveFile.prototype, "execute");

		ServerApp.run(initOptions);

		expect(logSpy).toHaveBeenCalledWith(serverRunning);
		expect(logSpy).toHaveBeenLastCalledWith(fileCreatedLog);

		initOptions.showTable
			? expect(logSpy).toHaveBeenCalledTimes(3)
			: expect(logSpy).toHaveBeenCalledTimes(2);

		// const createTableSpy = jest.spyOn(CreateTable.prototype, "execute"); // si pongo esto aquí
		// abajo, el ServerApp.run se ejecuta antes de que se cree el spy por lo que NUNCA se va a llamar

		expect(createTableSpy).toHaveBeenCalledTimes(1);
		expect(createTableSpy).toHaveBeenCalledWith({
			baseTable: initOptions.baseTable,
			limitTable: initOptions.limitTable,
			descriptionTable: initOptions.descriptionTable,
		});

		expect(saveFileSpy).toHaveBeenCalledTimes(1);
		expect(saveFileSpy).toHaveBeenCalledWith({
			fileContent: expect.any(String),
			outputDir: initOptions.outputDir,
			encoding: initOptions.encoding,
			name: initOptions.name,
		});
	});

	// pruebas unitarias del serer-app para evitar falsos positivos
	it("should run with custom values mockes", () => {
		/**
		 * 1) jest.mocked NO crea mocks. Es un helper SOLO DE TIPOS: jest.mocked(x)
		 *    devuelve el mismo x en runtime, únicamente lo re-tipa para TS.
		 *    Además, al hacer `execute = jest.mocked` ni siquiera lo llamaba: asignaba
		 *    la referencia de la función. Así que execute(options) devolvía el propio
		 *    options (identidad) y no registraba ninguna llamada -> el
		 *    toHaveBeenCalledWith reventaba con "received value must be a mock or spy".
		 *
		 * 2) jest.fn() a secas fallaba SOLO por tipado: con @jest/globals infiere
		 *    Mock<(...args: unknown[]) => unknown>, y `unknown` no es asignable al
		 *    `string` que devuelve CreateTable.execute. Por eso jest.fn(() => "")
		 *    sí colaba: la implementación le da la firma correcta.
		 *
		 * 3) La forma buena: jest.spyOn(...).mockReturnValue(...)
		 *    - spyOn SÍ devuelve un mock de verdad (registra llamadas y argumentos)
		 *    - mockReturnValue sustituye la implementación real (no se crean archivos)
		 *    - y al ser un spy, jest.restoreAllMocks() lo revierte al terminar, cosa
		 *      que NO pasaba al machacar directamente el prototype / global.console.log
		 *
		 *    Si prefiero jest.fn() tipado, el equivalente sería:
		 *    const createMock = jest.fn<CreateTable["execute"]>().mockReturnValue("");
		 */
		const createMock = jest
			.spyOn(CreateTable.prototype, "execute")
			.mockReturnValue("mocked table");

		const saveFileMock = jest
			.spyOn(SaveFile.prototype, "execute")
			.mockReturnValue(true);

		// mockImplementation vacío para silenciar la salida real por consola
		const logMock = jest.spyOn(console, "log").mockImplementation(() => {});

		ServerApp.run(initOptions);

		expect(logMock).toHaveBeenCalledWith("Server running...");

		expect(createMock).toHaveBeenCalledTimes(1);
		expect(createMock).toHaveBeenCalledWith({
			baseTable: initOptions.baseTable,
			limitTable: initOptions.limitTable,
			descriptionTable: initOptions.descriptionTable,
		});

		// como CreateTable está mockeado, SaveFile recibe EXACTAMENTE lo que devuelve el mock
		expect(saveFileMock).toHaveBeenCalledTimes(1);
		expect(saveFileMock).toHaveBeenCalledWith({
			fileContent: "mocked table",
			outputDir: initOptions.outputDir,
			encoding: initOptions.encoding,
			name: initOptions.name,
		});
	});
});
