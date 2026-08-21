import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../src/domain/entities/log.entity.ts";

describe("log.entity", () => {
	const newLog = new LogEntity({
		origin: getOriginFileName(import.meta.filename),
		message: "test message from log.entity.test",
		level: LogSeverityLevel.low,
	});
	it("should create a LogEntity instance", () => {
		expect(newLog).toBeInstanceOf(LogEntity);
	});
});
