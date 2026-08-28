/*
 * OJO: en ESM NO vale jest.mock().
 *
 * jest.mock() funciona porque babel-jest lo "hoistea" por encima de los imports del archivo:
 * cuando el módulo real se importa, el mock ya está registrado. Con ESM no hay hoisting
 * (ts-jest solo transpila, no reescribe el orden) y además los `import` se resuelven ANTES
 * de que corra una sola línea del test -> el jest.mock() llega tarde y se importa el Server
 * de verdad. Síntoma exacto: el test "pasa" pero en la consola sale
 * "Server running in port 3001" y jest se queja de "Cannot log after tests are done".
 *
 * La vía en ESM es jest.unstable_mockModule() + import() DINÁMICO: registras el mock y solo
 * después importas el módulo bajo test. Por eso app.ts se importa dentro del it().
 */
import { jest } from "@jest/globals";
import { envs } from "../src/config/envs.ts";

const startMock = jest.fn();
const serverMock = jest.fn(() => ({ start: startMock }));

jest.unstable_mockModule("../src/presentation/server.ts", () => ({
	Server: serverMock,
}));

describe("testing app.ts", () => {
	it("should call Server.start() with envs", async () => {
		await import("../src/app.ts");

		expect(serverMock).toHaveBeenCalledTimes(1);
		expect(serverMock).toHaveBeenCalledWith({
			port: envs.PORT, // el PORT de .env.test
			public_path: envs.PUBLIC_PATH,
			routes: expect.any(Function), // el Router de express es una función
		});
		expect(startMock).toHaveBeenCalledTimes(1);
	});
});
