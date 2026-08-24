import { jest } from "@jest/globals";
import { LogDatasource } from "../../../src/domain/dataSource/log.datasource.ts";
import { LogRepositoryImplementation } from "../../../src/infrastructure/repositories/log.repository.impl.ts";
import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../src/domain/entities/log.entity.ts";

describe("log.repository", () => {
	//necesito crear un mock del logDatasource
	const myMockLogDatasource = {
		// está obligado a ser getLogs y saveLog, cualquier otro nombre que le pongas se rompe
		getLogs: jest.fn<LogDatasource["getLogs"]>(),
		saveLog: jest.fn<LogDatasource["saveLog"]>(),
	};

	const logType: LogEntity = {
		origin: getOriginFileName(import.meta.filename),
		level: LogSeverityLevel.low,
		message: "message from test",
		createdAt: new Date(),
	};

	const newLogRepoImple = new LogRepositoryImplementation(myMockLogDatasource);

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("should saveLog call the datasource with arguments", async () => {
		await newLogRepoImple.saveLog(logType);

		expect(myMockLogDatasource.saveLog).toHaveBeenCalledWith(logType);
	});
	it("should getLogs call the datasource with arguments", async () => {
		await newLogRepoImple.getLogs(LogSeverityLevel.low);

		expect(myMockLogDatasource.getLogs).toHaveBeenCalledWith(
			LogSeverityLevel.low,
		);
	});
});
