/**
 * este seed.ts es un procedimiento similar al de app.ts pero
 * para el ámbito de desarrollo y del propio seed
 */

import { envs } from "../../config/envs.ts";
import { MongoDatabase } from "../mongodb/init.mongodb.ts";
import { CategoryModel } from "../mongodb/models/category.model.ts";
import { ProductModel } from "../mongodb/models/product.model.ts";
import { UserModel } from "../mongodb/models/user.model.ts";
import { seedData } from "./data.seed.ts";

(async () => {
	MongoDatabase.connect({
		dbName: envs.MONGO_DB_NAME,
		mongoUrl: envs.MONGO_URL,
	});

	await main();

	await MongoDatabase.disconnect();
})();

// esta función es para crear un número random para asignar usuarios y categorias randoms
const randomBetween0ToX = (x: number) => {
	return Math.floor(Math.random() * x);
};

async function main() {
	// 0. borrar todo
	await Promise.all([
		UserModel.deleteMany(), // esto destruye todo. ojo con hacerlo en producción
		CategoryModel.deleteMany(), // esto destruye todo. ojo con hacerlo en producción
		ProductModel.deleteMany(), // esto destruye todo. ojo con hacerlo en producción
	]);

	// 1. crear usuarios
	const users = await UserModel.insertMany(seedData.users);

	// 2. crear categorias
	const categories = await CategoryModel.insertMany(
		seedData.categories.map((category) => {
			return {
				...category,
				user: users[0]?._id,
			};
		}),
	);

	// 3. crear productos
	const products = await ProductModel.insertMany(
		seedData.products.map((product) => {
			return {
				...product,
				user: users[randomBetween0ToX(seedData.users.length - 1)]?._id,
				category:
					categories[randomBetween0ToX(seedData.categories.length - 1)]?._id,
			};
		}),
	);
}
