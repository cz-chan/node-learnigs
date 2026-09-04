import { envs } from "./config/envs.ts";
import { MongoDatabase } from "./data/mongodb/init.mongodb.ts";
import { AppRoutes } from "./presentation/routes.ts";
import { Server } from "./presentation/server.ts";

(async () => {
	main();
})();

async function main() {
	await MongoDatabase.connect({
		dbName: envs.MONGO_DB_NAME,
		mongoUrl: envs.MONGO_URL,
	});

	const server = new Server({
		port: envs.PORT,
		public_path: envs.PUBLIC_PATH,
		routes: AppRoutes.routes,
	});

	server.start();
}
