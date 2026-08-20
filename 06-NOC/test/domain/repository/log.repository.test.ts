import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../src/domain/entities/log.entity.ts";
import { LogRepository } from "../../../src/domain/repository/log.repository.ts";

describe("log.repository", () => {
	// creo el objeto log que va a recibir y que va a imprimir
	const newLog = new LogEntity({
		origin: getOriginFileName(import.meta.filename),
		message: "message testing from log.repository.test",
		level: LogSeverityLevel.medium,
	});

	// creo la implementación de la clase ambstracta para que está sí pueda ser instanciada
	// `extends` y no `implements`: implements solo existe en TS (se borra al compilar) y
	// no crea cadena de prototipos, así que en runtime el instanceof daría false.
	class mockLogRepository extends LogRepository {
		async saveLog(log: LogEntity): Promise<boolean | void> {
			return;
		}
		async getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]> {
			return [newLog];
		}
	}
	const myMockLogRepo = new mockLogRepository();

	it("should be an instance of LogRepository", () => {
		expect(myMockLogRepo).toBeInstanceOf(LogRepository);
	});

	it("logRepository should be contain a methods that follow 'function' typeof", () => {
		expect(typeof myMockLogRepo.saveLog).toBe("function");
		expect(typeof myMockLogRepo.getLogs).toBe("function");
	});

	it("should be resolver with an element (new log)", async () => {
		await expect(myMockLogRepo.saveLog(newLog)).resolves.toBeUndefined();
	});
});
