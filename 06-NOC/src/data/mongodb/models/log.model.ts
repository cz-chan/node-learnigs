import mongoose from "mongoose";
// estamos siguiendo la estructura de los log.entity.ts con level, message, createdAt y origin

const logSchema = new mongoose.Schema({
	// este esquema es lo que voy a usar para crear el modelo de mongoose
	level: {
		type: String,
		enum: ["low", "medium", "high"],
		default: "low",
	},
	message: {
		type: String,
		require: true,
	},
	origin: {
		type: String,
	},
	createdAt: {
		type: Date,
		default: new Date(),
	},
});

// se exporta aquí
export const LogMongooseModel = mongoose.model("log", logSchema);
