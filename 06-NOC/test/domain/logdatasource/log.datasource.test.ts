import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import type { LogDatasource } from "../../../src/domain/dataSource/log.datasource.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../src/domain/entities/log.entity.ts";

describe("log.datasource.ts ", () => {
	const newLog = new LogEntity({
		origin: getOriginFileName(import.meta.filename),
		message: "test message from log.datasource.test",
		level: LogSeverityLevel.low,
	});

	// para las clases abstractas necesitas crearte un mock
	class MockLogDatasource implements LogDatasource {
		async saveLog(log: LogEntity): Promise<boolean | void> {
			return;
		}
		async getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]> {
			return [newLog];
		}
	}

	it("should test the abstract class", async () => {
		/**
		 * necesitamos que el MockLogDatasource implemete la interfaz que buscamos
		 * y con que los métodos regresen algo, es más que suficiente
		 */

		const mockLogDatasource = new MockLogDatasource();
		expect(mockLogDatasource).toBeInstanceOf(MockLogDatasource);

		expect(typeof mockLogDatasource.getLogs).toBe("function");
		expect(typeof mockLogDatasource.saveLog).toBe("function");

		await mockLogDatasource.saveLog(newLog);

		const log = await mockLogDatasource.getLogs(LogSeverityLevel.high);

		expect(log).toHaveLength(1);
		expect(log[0]).toBeInstanceOf(LogEntity);
	});
});
