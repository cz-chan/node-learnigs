import { jest } from "@jest/globals";
import type { LogRepository } from "../../../../src/domain/repository/log.repository.ts";
import type {
	ErrorCallback,
	SuccessCallback,
} from "../../../../src/domain/useCases/checks/check-service.use-case.ts";
import { CheckMultipleServices } from "../../../../src/domain/useCases/checks/check-multiple-service.use-case.ts";
import { LogEntity } from "../../../../src/domain/entities/log.entity.ts";

describe("check-multiple-service.use-case", () => {
	// reseteamos todos mock que me hacen falta para cada uno de los test y no mancharlos

	/**
	 * creamos los .fn() para simular las llamadas a las distintas funciones que deben
	 * ser llamadas al inicializar a través del constructor. estos fn() no pueden ser
	 * genéricos
	 */

	// creo que mock para el logReposirtories que tiene un saveLog y getLogs pero que a su vez tiene que contener más de un LogRepository
	const mockMultipleLogRepository = [
		{
			saveLog: jest.fn<LogRepository["saveLog"]>(),
			getLogs: jest.fn<LogRepository["getLogs"]>(),
		},
	];

	// construimos las otras 2 funciones que recibe
	const successCallback = jest.fn<SuccessCallback>();
	const errorCallback = jest.fn<ErrorCallback>();

	let checkMultipleService: CheckMultipleServices;

	beforeEach(() => {
		jest.clearAllMocks();
		// instancia nueva por test: aísla estado interno, no solo el historial de mocks
		checkMultipleService = new CheckMultipleServices(
			mockMultipleLogRepository,
			successCallback,
			errorCallback,
		);
	});

	it("should call successCallback when fetch returns true", async () => {
		const wasSuccess = await checkMultipleService.execute(
			"https://c12z.io/biblioteca/la-sociedad-del-cansancio",
		);
		expect(wasSuccess).toBeTruthy();
		expect(successCallback).toHaveBeenCalled();
		expect(errorCallback).not.toHaveBeenCalled();

		/**
		 * se que tiene que desestructurarse y a su vez ser llamada por cada uno de los saveLogs que contenga
		 *
		 * el problema que estaba teniendo aquí es que estava esperando de la desestructuración un único log
		 * pero el mockMultiple... me devolvía varios. lo que tenía que hacer era primero la desestructuración
		 * con el forEach y después hacer el expect()... de cada uno de esos saveLogs
		 *
		 */
		// expect(
		// 	mockMultipleLogRepository.forEach(({ saveLog }) => {
		// 		console.log(saveLog);

		// 		return saveLog;
		// 	}),
		// ).toHaveBeenCalledWith(expect.any(LogEntity));

		mockMultipleLogRepository.forEach((mockRepo) => {
			expect(mockRepo.saveLog).toHaveBeenCalledWith(expect.any(LogEntity));
		});
	});

	it("should call errorCallback when fetch fail", async () => {
		const wasFail = await checkMultipleService.execute(
			"https://c12z.io/random-url",
		);
		expect(wasFail).toBeFalsy();
		expect(successCallback).not.toHaveBeenCalled();
		expect(errorCallback).toHaveBeenCalled();

		mockMultipleLogRepository.forEach((mockRepo) => {
			expect(mockRepo.saveLog).toHaveBeenCalledWith(expect.any(LogEntity));
		});
	});
});
