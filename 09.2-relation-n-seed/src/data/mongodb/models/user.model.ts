import mongoose from "mongoose";

// user models

const userSchema = new mongoose.Schema({
	name: {
		type: String,
		required: [true, "Name is required"],
	},
	email: {
		type: String,
		required: [true, "Email is required"],
	},
	emailValidated: {
		type: Boolean,
		default: false,
	},
	password: {
		type: String,
		required: [true, "Password is required"],
	},
	avatar: {
		type: String,
	},
	role: {
		type: [String],
		default: ["USER_ROLE"],
		enum: ["ADMIN_ROLE", "USER_ROLE"],
	},
});

userSchema.set("toJSON", {
	// esto lo que hace es qeu el objeto, cunado pasa a json, le cambias la visibilidad de las propiedades
	// o le dices qué quieres mostrasr y como
	virtuals: true,
	versionKey: false, // hace que no se vea el __v,
	transform: function (doc, { _id, password, ...rest }) {
		return rest; // hago que devuelva el rest (todo excepto el __v y _id)
	},
});

export const UserModel = mongoose.model("User", userSchema);
