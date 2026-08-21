import { jest } from "@jest/globals";
import type { LogRepository } from "../../../../src/domain/repository/log.repository.ts";
import type {
	ErrorCallback,
	SuccessCallback,
} from "../../../../src/domain/useCases/checks/check-service.use-case.ts";
import { CheckService } from "../../../../src/domain/useCases/checks/check-service.use-case.ts";
import { LogEntity } from "../../../../src/domain/entities/log.entity.ts";

describe("check-service.use-case", () => {
	/**
	 * cuando usas mockFunctions y tienes más de un test, necesitas limpiar después
	 * de cada una de las pruebas los mocks para que siempre partan de la base que
	 * esperas y no tener un ruido o errores si en los tests has modificado algo
	 */
	beforeEach(() => {
		jest.clearAllMocks();
	});

	/**
	 * para satisfacer las dependencias que necesita el CheckService necesitas crear
	 * mocks porque es la forma en la que jest puede saber que algo ha sido llamado
	 *
	 * el genérico de jest.fn<T>() es obligatorio al importar jest desde "@jest/globals":
	 * sin él la firma es UnknownFunction y el retorno queda en unknown -> no encaja con
	 * el contrato de LogRepository
	 */
	const mockRepo = {
		//ojo al saveLog en singular y al getLogs en plural, es estrictamente eso
		saveLog: jest.fn<LogRepository["saveLog"]>(),
		getLogs: jest.fn<LogRepository["getLogs"]>(),
	};
	const successCallback = jest.fn<SuccessCallback>();
	const errorCallback = jest.fn<ErrorCallback>();

	const checkSercvice = new CheckService(
		mockRepo,
		successCallback,
		errorCallback,
	);

	it("should call successCallback when fetch returns true", async () => {
		const wasSuccess = await checkSercvice.execute("https://c12z.io");
		expect(wasSuccess).toBeTruthy();
		expect(successCallback).toHaveBeenCalled();
		expect(errorCallback).not.toHaveBeenCalled();

		// tiene que llamarse con al menos esa entidad, indistintamente de lo que tenga dentro
		expect(mockRepo.saveLog).toHaveBeenCalledWith(expect.any(LogEntity));
	});

	it("should call errorCallback when fetch fail", async () => {
		const wasSuccess = await checkSercvice.execute(
			"https://c12z.io/random-url",
		);
		expect(wasSuccess).toBeFalsy();
		expect(successCallback).not.toHaveBeenCalled();
		expect(errorCallback).toHaveBeenCalled();

		// tiene que llamarse con al menos esa entidad, indistintamente de lo que tenga dentro
		expect(mockRepo.saveLog).toHaveBeenCalledWith(expect.any(LogEntity));
	});
});
