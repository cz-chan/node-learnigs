import mongoose, { Schema } from "mongoose";

// category models: cómo se tienen que ver las categorías

const productSchema = new mongoose.Schema({
	name: {
		type: String,
		required: [true, "Name is required"],
		unique: true,
	},
	isAvailable: {
		// la propiedades deben tener exactamente los mismos nombres. no puedo poner
		// isAvailable y en los service o entities available aunque sean lo mismo y para lo mismo
		type: Boolean,
		default: false,
	},
	price: {
		type: Number,
		default: 0,
	},
	description: {
		type: String,
		required: true,
	},
	// toda categorías debe tener una realción con el schema de userSchema
	user: {
		type: Schema.Types.ObjectId, // esto nos obliga a que sea un id de mongo
		ref: "User", // esta referencia es el nombre que le pusiste al modelo (en este schema es "Product" ⬇️)
		require: true,
	},

	category: {
		type: Schema.Types.ObjectId,
		ref: "Category", // la referncia al category es ese nombre "Category" que le pusiste
		require: true,
	},
});

export const ProductModel = mongoose.model("Product", productSchema);
