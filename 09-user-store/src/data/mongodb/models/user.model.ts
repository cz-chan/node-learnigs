import mongoose from "mongoose";

// user models

const userSchema = new mongoose.Schema({
	name: {
		type: String,
		require: [true, "Name is required"],
	},
	email: {
		type: String,
		required: [true, "Email is required"],
	},
	password: {
		type: String,
		require: [true, "Password is required"],
	},
	avatarUser: {
		type: String,
	},
	role: {
		type: [String],
		default: ["USER_ROLE"],
		enum: ["ADMIN_ROLE", "USER_ROLE"],
	},
});

export const UserModel = mongoose.model("User", userSchema);
