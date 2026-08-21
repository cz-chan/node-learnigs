import { jest } from "@jest/globals";
import {
	envs,
	getEmail,
	getNumber,
	getPassword,
} from "../../../src/config/plugins/envs.ts";

// necesito hacer un afterEach para restaurar todos los
// process.env por defecto
const originalEnv = { ...process.env };
afterEach(() => {
	process.env = { ...originalEnv };
});

describe("envs.plugin.ts", () => {
	it("should return envs options", () => {
		// console.log(envs);

		expect(envs).toEqual({
			PORT: 3000,
			MAILER_EMAIL: "test@test.com",
			MAILER_EMAIL_KEY: "test-key-0123456789",
			MAILER_SERVICE: "test",
			MONGO_URL: "mongodb://chema:123456789abc@localhost:27017/",
			MONGO_DB_NAME: "NOC-TEST",
			MONGO_USER: "chema",
			MONGO_PASS: "123456789abc",
			POSTGRES_URL:
				"postgresql://postgres:123456789abc@localhost:5432/NOC-TEST",
		});
	});

	it("should return error if not found PORT", async () => {
		jest.resetModules(); // RESETEAMOS TODO PARA QUE VUELVA A CARGAR LOS ENVS

		// process.env.PORT = "ABC"; // este error salta antes de entrar el try porque no es un number
		process.env.PORT = "999999999"; // este error salta antes de entrar el try porque no es un number
		try {
			await import("../../../src/config/plugins/envs.ts");
			expect(true).toBe(false);
		} catch (error) {
			expect(`${error}`).toContain(
				`Environment variable PORT must be a valid port (0-65535)`,
			);
		}
	});

	it("should be return missing env error", async () => {
		jest.resetModules();
		process.env.MAILER_EMAIL = "";

		try {
			await import("../../../src/config/plugins/envs.ts");
			expect(true).toBe(false);
		} catch (error) {
			expect(`${error}`).toContain("Missing env variable");
		}
	});

	it("devuelve un number cuando el valor es numérico", () => {
		process.env.ABC = "3000"; // string, ojo: en process.env todo es string
		expect(getNumber("ABC")).toBe(3000); // ¿qué tipo esperas aquí, "3000" o 3000?
		expect(typeof getNumber("ABC")).toBe("number");
	});

	it("lanza si el valor no es un número", () => {
		process.env.ABC = "ABC"; // existe, pero Number() lo convierte en NaN

		// tengo que pasarle la llamada envuelta en una función
		//  anónima para que sea Jest quien la ejecute dentro
		// de su try
		expect(() => getNumber("ABC")).toThrow(
			new Error('Environment variable ABC must be a number, got "ABC"'),
		);
		// ojo: toThrow necesita una FUNCIÓN, no el resultado:
		// https://jestjs.io/docs/expect#tothrowerror
	});

	it("lanza si la variable no existe", () => {
		delete process.env.ABC; // aseguras que no está
		expect(() => getNumber("ABC")).toThrow(
			new Error("Missing env variable: ABC"),
		);
	});

	it("devuelve el email cuando es válido", () => {
		const email = "ho3l4@test.com";
		process.env.EMAIL_TEST = email;

		expect(getEmail("EMAIL_TEST")).toBe(email);
	});
	it("should return an error if email doesnt follow the Regex schema", () => {
		const email = "ho3l4#test.com";
		process.env.TEST_EMAIL = email;

		// se tiene que pasar como un string "TEST_EMAIL"
		expect(() => getEmail("TEST_EMAIL")).toThrow(
			new Error(
				`Environment variable TEST_EMAIL must be a valid email, got "${email}"`,
			),
		);
	});

	it("return the pass if it has more than 16 characters", () => {
		const pass = "qwertyuiopasdfghjklñzxcvbnm2";
		process.env.EMAIL_PASS = pass;

		expect(getPassword("EMAIL_PASS")).toBe(pass);
	});

	it("return an error if it has less than 16 characters", () => {
		const pass = "qwerty";
		process.env.EMAIL_PASS = pass;

		expect(() => getPassword("EMAIL_PASS")).toThrow(
			new Error("Password must contain at least 16 characters"),
		);
	});

	it("return an error if pass does not exist", () => {
		delete process.env.EMAIL_PASS;

		expect(() => getPassword("EMAIL_PASS")).toThrow(
			new Error("Missing env variable: EMAIL_PASS"),
		);
	});

	it("throw console.log if loadEnvFile fail", async () => {
		// el try/catch es top-level: no hay función que llamar, se ejecuta al evaluarse
		// el módulo. Por eso hay que reevaluarlo entero con loadEnvFile roto a propósito
		jest.resetModules();

		// en ESM no vale jest.mock: hay que usar unstable_mockModule, y SIEMPRE
		// antes del import dinámico del módulo que lo consume
		jest.unstable_mockModule("node:process", () => ({
			loadEnvFile: () => {
				throw new Error("boom");
			},
		}));

		// mockImplementation vacío para que el log no ensucie la salida del test
		const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});

		await import("../../../src/config/plugins/envs.ts");

		expect(logSpy).toHaveBeenCalledWith("Error en el loadEnvFile");
		jest.restoreAllMocks();
	});
});
