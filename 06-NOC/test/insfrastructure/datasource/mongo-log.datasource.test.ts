import mongoose from "mongoose";
import { envs } from "../../../src/config/plugins/envs.ts";
import { MongoDB } from "../../../src/data/mongodb/init.mongo.ts";
import { MongoLogDatasource } from "../../../src/infrastructure/datasources/mongo-log.datasource.ts";
import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../src/domain/entities/log.entity.ts";
import { jest } from "@jest/globals";
import { LogMongooseModel } from "../../../src/data/mongodb/models/log.model.ts";

describe("mongo-log.datasource", () => {
	// como necesito conectarme a la db, voy a necesitar crear dicha conexión antes de todo
	beforeAll(async () => {
		await MongoDB.connect({
			dbName: envs.MONGO_DB_NAME,
			mongoURL: envs.MONGO_URL,
		});
	});

	afterEach(async () => {
		// limpio la db de los logs del testin para que no haya interferencias ya que deben ser atómicas
		await LogMongooseModel.deleteMany();
	});

	afterAll(async () => {
		// me desconecto de la db
		mongoose.connection.close();
	});

	const mongoLogDatasource = new MongoLogDatasource();
	const logType: LogEntity = {
		origin: getOriginFileName(import.meta.filename),
		level: LogSeverityLevel.low,
		message: "test message",
		createdAt: new Date(),
	};

	it("should create a log", async () => {
		const logSpy = jest.spyOn(console, "log");

		await mongoLogDatasource.saveLog(logType);

		expect(logSpy).toHaveBeenCalled();
		expect(logSpy).toHaveBeenCalledWith(
			"Mongo log created:",
			// "6a8c54b07e5ca02689c73a36", como el id siempre es único, podemos esperar que nos devuelva un string
			expect.any(String),
		);
	});

	it("should get logs", async () => {
		// necesito crear al menos un log para que el getLog no de error
		await mongoLogDatasource.saveLog(logType);

		// es low porque así he decidido ponerlo en el logType
		const logs = await mongoLogDatasource.getLogs(LogSeverityLevel.low);

		expect(logs.length).toBe(1);
	});
});
