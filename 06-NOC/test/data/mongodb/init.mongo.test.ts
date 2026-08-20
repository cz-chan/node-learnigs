import mongoose from "mongoose";
import { MongoDB } from "../../../src/data/mongodb/init.mongo.ts";

describe("init MongoDB", () => {
	// cerramos la conexiton abierta
	afterAll(async () => {
		await mongoose.connection.close();
	});

	// ponemos el ! (not null operator) porque sabemos en este punto que siempre van a llegar
	const mongoURL = process.env.MONGO_URL!;
	const mongoDBName = process.env.MONGO_DB_NAME!;

	it("should be connect to mongoDB", async () => {
		// estas son las variables uqe tengo para mongo y como ya he probado el envs.ts,
		// se que van a llegar
		// console.log(process.env.MONGO_URL, process.env.MONGO_DB_NAME);

		const connected = await MongoDB.connect({
			dbName: mongoDBName,
			mongoURL: mongoURL,
		});
		// console.log(connected)

		expect(connected).toBeTruthy();
	});

	it("should be an error if mongoDB is not connected", async () => {
		const randomURL =
			"mongodb://chema:123456789abc@doblelocalhostlocalhost:27017/";
		try {
			const connected = await MongoDB.connect({
				dbName: mongoDBName,
				mongoURL: randomURL,
			});
			expect(true).toBeFalsy(); // esto nunca se ejecuta y pasa al catch
		} catch (error) {
			expect(`${error}`).toContain("Error en la conexión");
		}
	});
});
