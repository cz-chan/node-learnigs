/**
 * mongoose es útil para hacer conexiones entre mongodb y nodejs
 */
import mongoose from "mongoose";

export interface ConnectionOptions {
	mongoURL: string;
	dbName: string;
}

export class MongoDB {
	static async connect(options: ConnectionOptions) {
		const { dbName, mongoURL } = options;

		// como la db puede estar arriba o no, hay que hacer un trycatch
		try {
			await mongoose.connect(mongoURL, { dbName: dbName });

			console.log("Mongo connected");
		} catch (error) {
			console.log("Mongo connection error", { error });
			throw error; // si lanzas un throw en un catch, para el flujo
		}
	}
}
