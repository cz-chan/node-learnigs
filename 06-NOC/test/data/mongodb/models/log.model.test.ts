import mongoose from "mongoose";
import { MongoDB } from "../../../../src/data/mongodb/init.mongo.ts";
import { getOriginFileName } from "../../../../src/config/helpers/origin.ts";
import { LogMongooseModel } from "../../../../src/data/mongodb/models/log.model.ts";

describe("log.model tests", () => {
	// cerramos la conexiton abierta
	afterAll(async () => {
		await mongoose.connection.close();
	});

	const mongoURL = process.env.MONGO_URL!;
	const mongoDBName = process.env.MONGO_DB_NAME!;

	beforeAll(async () => {
		await MongoDB.connect({
			dbName: mongoDBName,
			mongoURL: mongoURL,
		});
	});

	it("should return LogModel", async () => {
		// puedo importarlo porque ya he hecho los tests del origin.ts y
		// sé que va a quitar el .test tb
		const originFilename = getOriginFileName(import.meta.filename);

		// creo un enum para satisfacer el tipo de dato que espera el level porque
		// si coloco un string como 'low' me da un error de tipo
		enum severiryLevel {
			low = "low",
			medium = "medium",
			high = "high",
		}

		const logData = {
			origin: originFilename,
			message: "test model.test message",
			level: severiryLevel.low,
		};

		const logMongoModel = await LogMongooseModel.create(logData);
		// console.log(logMongoModel);
		/**
     * console.log:
      {
        level: 'low',
        message: 'test model.test message',
        origin: 'log.model',
        createdAt: 2026-08-20T13:52:20.163Z,
        _id: new ObjectId('6a87069462c232377f26a984'),
        __v: 0
      }
     */

		expect(logMongoModel).toEqual(
			expect.objectContaining({
				...logMongoModel,
				id: expect.any(String),
				createdAt: expect.any(Date),
			}),
		);

		// borramos el registro del test para uqe no se quede en la db
		await LogMongooseModel.findByIdAndDelete(logMongoModel.id);
	});

	it("should return the schema object", () => {
		const schema = LogMongooseModel.schema.obj;
		// console.log(schema);

		expect(schema).toEqual(
			expect.objectContaining({
				level: {
					type: expect.any(Function),
					enum: ["low", "medium", "high"],
					default: "low",
				},
				message: { type: expect.any(Function), require: true },
				origin: { type: expect.any(Function) },
				createdAt: { type: expect.any(Function), default: expect.any(Date) },
			}),
		);
	});
});
