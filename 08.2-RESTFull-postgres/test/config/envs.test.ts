// esto ya se testeo en el 06-NOC
import { jest } from "@jest/globals";
import {
	envs,
	getEmail,
	getNumber,
	getPassword,
	getPort,
} from "../../src/config/envs.ts";

// necesito hacer un afterEach para restaurar todos los
// process.env por defecto
const originalEnv = { ...process.env };
afterEach(() => {
	process.env = { ...originalEnv };
});

describe("envs.ts", () => {
	it("should return envs options", () => {
		expect(envs).toEqual({
			PORT: envs.PORT,
			PUBLIC_PATH: envs.PUBLIC_PATH,
		});
	});

	// los 2 test probados son para que siempre salte un error cuando no se pasa la variable
	it("should be return an error if port is not a valid PORT number", async () => {
		jest.resetModules(); // para resetear todas las envs desde un inicio cunado empieza el test

		process.env.PORT = "1000000000000000";
		// necesitamos un trycatch para capturar el error
		try {
			await import("../../src/config/envs.ts"); // importamos el path del envs
			expect(true).toBe(false); // esto nunca se va a ejecutar pq buscamos el error
		} catch (error) {
			expect(`${error}`).toContain(
				`Environment variable PORT must be a valid port (0-65535), got "${process.env.PORT}"`,
			);
		}
	});

	it("should return an error if PUBLIC_PATH is not sent", async () => {
		jest.resetModules();

		process.env.PUBLIC_PATH = "";
		try {
			await import("../../src/config/envs.ts");
			expect(true).toBe(false);
		} catch (error) {
			expect(`${error}`).toContain(`Missing env variable: PUBLIC_PATH`);
		}
	});

	// los siguientes tests serían para probar si las funciones de get... funcionan como se espera + trycatch del loadEnvFile()

	/**
	 * Para testear el trycatch necesito 2 ramas, success y fail
	 *
	 *  Para cubrir el catch, fail, necesitas que loadEnvFile se lance.
	 * No puedes borrar el .env del disco, así que mockeas el módulo.
	 *
	 * Como el proyecto es ESM, el jest.mock() no funciona, para eso
	 * se usa el jest.unstable_mockModule(ruta, factory). En estos
	 * casos, la ruta de los test siempre deben seguir el mismo orden:
	 *  jest.resetModules() → unstable_mockModule → await import
	 *
	 * para el factory, importas { loadEnvFile } from "node:process"
	 * y al mockear el node:process, reemplazas el módulo.
	 *
	 * Para verificar el catch necesitas el spyOn del (console, "log")
	 *
	 *
	 * Para el success necesitas el mismo patron pero con loadEnvFile: jest.fn()
	 *
	 *
	 */
	it("should be return an error if loadEnvFile does not work ", async () => {
		jest.resetModules(); // reset de los modulos siempre

		const loadEnvFile = jest.fn(() => {
			throw new Error("ENOENT: no such file or directory, open '.env'");
			// unstable_mockModule es la versión ESM de jest.mock (hay que registrarla
			// ANTES del import dinámico, y el import tiene que ser dinámico)
		});
		jest.unstable_mockModule("node:process", () => ({
			loadEnvFile,
			default: process,
		}));

		const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});

		await import("../../src/config/envs.ts");

		expect(loadEnvFile).toHaveBeenCalled();
		expect(logSpy).toHaveBeenCalledWith("Error en el loadEnvFile");

		logSpy.mockRestore();
		jest.resetModules();
	});

	// igual que el anterior pero como el loadEnvFile se llama existosamente, no hay error
	it("should not log anything if loadEnvFile works", async () => {
		jest.resetModules();

		jest.unstable_mockModule("node:process", () => ({
			loadEnvFile: jest.fn(),
			default: process,
		}));

		const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});

		await import("../../src/config/envs.ts");

		expect(logSpy).not.toHaveBeenCalled();

		logSpy.mockRestore();
		jest.resetModules();
	});

	// para los gets...
	it("should be return an error if port is not send: getPort", async () => {
		jest.resetModules(); // para resetear todas las envs desde un inicio cunado empieza el test

		delete process.env.PORT;
		// necesitamos un trycatch para capturar el error
		try {
			await import("../../src/config/envs.ts"); // importamos el path del envs
			expect(true).toBe(false); // esto nunca se va a ejecutar pq buscamos el error
		} catch (error) {
			expect(`${error}`).toContain(`Missing env variable: PORT`);
		}
	});

	it("should return an error if it is not a number", async () => {
		jest.resetModules();
		process.env.ABC = "abc";

		// tengo que pasarle la llamada envuelta en una función
		//  anónima para que sea Jest quien la ejecute dentro
		// de su try
		expect(() => getNumber("ABC")).toThrow(
			new Error(
				`Environment variable ABC must be a number, got "${process.env.ABC}"`,
			),
		);
	});
	it("should return an error if email is not a valid email", async () => {
		jest.resetModules();
		const randomEmail = "juanto@comunica.com";
		const badRandomEmail = "juanto@comunica!.com";
		process.env.RANDOM_EMAIL = randomEmail;
		process.env.BAD_RANDOM_EMAIL = badRandomEmail;

		// tengo que pasarle la llamada envuelta en una función
		//  anónima para que sea Jest quien la ejecute dentro
		// de su try
		expect(() => getEmail("BAD_RANDOM_EMAIL")).toThrow(
			new Error(
				`Environment variable BAD_RANDOM_EMAIL must be a valid email, got "${process.env.BAD_RANDOM_EMAIL}"`,
			),
		);
		expect(() => getEmail("RANDOM_EMAIL")).not.toThrow();
	});

	it("should return an error if password is not a valid pass", async () => {
		jest.resetModules();
		const randomPass = "estapasswordsolotiene23";
		const badRandomPass = "bailandolasalsa";
		process.env.RANDOM_PASS = randomPass;
		process.env.BAD_RANDOM_PASS = badRandomPass;

		// tengo que pasarle la llamada envuelta en una función
		//  anónima para que sea Jest quien la ejecute dentro
		// de su try
		expect(() => getPassword("BAD_RANDOM_PASS")).toThrow(
			new Error(
				`Password must contain at least 16 characters. Your pass contain only ${badRandomPass.length}`,
			),
		);
		expect(() => getPassword("RANDOM_PASS")).not.toThrow();
	});
});
