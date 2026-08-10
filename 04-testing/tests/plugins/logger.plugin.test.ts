/**
  HAY COSAS DE CIERTOS ELEMENTOS QUE TIENES IMPLEMENTADOS CON LIBRERIAS EXTERNAR QUE NO TIENE
  SENTIDO TESTEAR.

  Elementos como qeu dicha librería haga bien su función o que tu implementación está bien hecha
  no tiene sentido porque ya está la propia librería para hacer eso. Lo que tienes que probar es la 
  lógica de negocio y aquello que te hace falta a ti de eso y lo que esperas que pase al usar 
  dicha librería.

  En este caso, tiene sentido que se llame al logger con el servicio esperado y con los métodos
  concreto que has construido y que te interesan 
 */
import {
	buildLogger,
	logger as winstonLogger,
} from "../../../02-bases/src/plugins/logger.plugin.js";
// como la exporta por defecto no tengo que envolverla como un obj

describe("test on logger.plugin", () => {
	it("buildLogger should return a function logger", () => {
		const logger = buildLogger("test");

		expect(typeof logger.log).toBe("function");
		expect(typeof logger.error).toBe("function");
	});

	it("logger.log should blog a message", () => {
		const winstonSpyLoggerMock = jest.spyOn(winstonLogger, "log");
		const message = "test message";
		const service = "test service";

		const logger = buildLogger(service); // el loger siempre recive un servicio
		logger.log(message); // el log siempre va a mandar un mensaje

		// el logger de winstoncomo mínimo debe ser llamado
		expect(winstonSpyLoggerMock).toHaveBeenCalled();
		expect(winstonSpyLoggerMock).toHaveBeenCalledWith(
			"info",
			expect.objectContaining({
				// esto me dice que COMO MÍNIMO debe tener esta info (falta el timestamp)
				level: "info",
				message,
				service,
			}),
		);
	});
});
