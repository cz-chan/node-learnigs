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

export const UserModel = mongoose.model("User", userSchema);
