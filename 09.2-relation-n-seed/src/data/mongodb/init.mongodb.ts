import mongoose from "mongoose";

interface ConnectionOptions {
	mongoUrl: string;
	dbName: string;
}

export class MongoDatabase {
	// como no voy a tener inyec. de dependencias, puedo hacerlo estático (y me evito crear nada)

	static async connect(options: ConnectionOptions) {
		const { mongoUrl, dbName } = options;

		try {
			await mongoose.connect(mongoUrl, {
				dbName: dbName,
			});

			return true;
		} catch (error) {
			console.log("Mongo connection error", error);
			throw error;
		}
	}

	static async disconnect() {
		await mongoose.disconnect();
	}
}
