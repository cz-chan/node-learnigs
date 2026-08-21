import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../src/domain/entities/log.entity.ts";

const logObj = {
	origin: getOriginFileName(import.meta.filename),
	message: "test message from log.entity.test",
	level: LogSeverityLevel.low,
	createdAt: new Date(),
};

const newLog = new LogEntity(logObj);
const jsonType = `{
	"level": "low",
	"message": "Service https://c12z.io working",
	"createdAt": "2026-08-21T08:07:55.096Z",
	"origin": "check-multiple-service.use-case"
}`;
describe("log.entity", () => {
	it("should create a LogEntity instance", () => {
		expect(newLog).toBeInstanceOf(LogEntity);
		expect(newLog.origin).toBe("log.entity");
	});

	it("should create a LogEntity from JSON", () => {
		const logJSON = LogEntity.fromJSON(jsonType);

		expect(logJSON.level).toBe(LogSeverityLevel.low);
		expect(typeof logJSON.createdAt.getDate()).toBe("number");
	});

	it("should create a LogEntity from Object", () => {
		const objLog = LogEntity.fromObject(logObj);

		expect(objLog).toBeInstanceOf(LogEntity);
	});
});

describe("fromJSON errors", () => {
	it("should throw if json is not valid", () => {
		const logJSON = LogEntity.fromJSON(jsonType);

		expect(() => LogEntity.fromJSON("not-a-json")).toThrow();
	});

	it("should throw if message is missing", () => {
		const json = JSON.stringify({ ...logObj, message: "" });
		expect(() => LogEntity.fromJSON(json)).toThrow("Message is required");
	});
	it("should throw if origin is missing", () => {
		const json = JSON.stringify({ ...logObj, origin: "" });
		expect(() => LogEntity.fromJSON(json)).toThrow("Origin is required");
	});

	it("should throw if level is not a valid severity", () => {
		const json = JSON.stringify({ ...logObj, level: "critical" });
		expect(() => LogEntity.fromJSON(json)).toThrow(
			"The level can only be 'low', 'medium' or 'high'.",
		);
	});
	it("should throw if createdAt is not a valid date", () => {
		const json = JSON.stringify({ ...logObj, createdAt: "no-date" });
		expect(() => LogEntity.fromJSON(json)).toThrow(
			"createdAt is not a valid date.",
		);
	});
});
describe("fromObject errors", () => {
	it("should throw if message is missing", () => {
		expect(() => LogEntity.fromObject({ ...logObj, message: "" })).toThrow(
			"Message is required",
		);
	});

	it("should throw if level is not a valid severity", () => {
		expect(() =>
			LogEntity.fromObject({ ...logObj, level: "critical" }),
		).toThrow("The level can only be 'low', 'medium' or 'high'.");
	});

	it("should throw if level is not a valid origin", () => {
		expect(() => LogEntity.fromObject({ ...logObj, origin: "" })).toThrow(
			"Origin is required",
		);
	});
	it("should throw if level is not a valid date", () => {
		expect(() => LogEntity.fromObject({ ...logObj, createdAt: "" })).toThrow(
			"createdAt is not a valid date.",
		);
	});
});
