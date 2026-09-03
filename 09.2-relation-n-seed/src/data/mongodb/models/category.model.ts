import mongoose, { Schema } from "mongoose";

// category models: cómo se tienen que ver las categorías

const categorySchema = new mongoose.Schema({
	name: {
		type: String,
		required: [true, "Name is required"],
		unique: true,
	},
	isAvailable: {
		// todas las properties necesitan tener el mismo nombre
		type: Boolean,
		default: false,
	},
	// toda categorías debe tener una realción con el schema de userSchema
	user: {
		type: Schema.Types.ObjectId, // esto nos obliga a que sea un id de mongo
		ref: "User", // esta referencia es el nombre que le pusiste al modelo (en este schema es "Category" ⬇️)
		required: true,
	},
});

/*
este set permite qeu cuando el objet pase a json, por x o y razón y se muestre como tal,
le cambias la visibilidad de las propiedades o le dices qué quieres mostrasr y como
*/
categorySchema.set("toJSON", {
	virtuals: true,
	versionKey: false, // hace que no se vea el __v,
	transform: function (doc, { _id, __v, ...rest }) {
		return rest; // hago que devuelva el rest (todo excepto el __v y _id)
	},
});

export const CategoryModel = mongoose.model("Category", categorySchema);
