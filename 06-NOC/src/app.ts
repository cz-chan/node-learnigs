import { envs } from "./config/plugins/envs.ts";
import { MongoDB } from "./data/mongodb/init.mongo.ts";
import { ServerApp } from "./presentation/server.ts";

(async () => {
	main();
})();

// la hago async para poder esperar a la conexión de mongo
async function main() {
	await MongoDB.connect({
		mongoURL: envs.MONGO_URL,
		dbName: envs.MONGO_DB_NAME,
	});
	// ServerApp.start();
	// console.log(envs.PORT);
	// console.log(envs.MAILER_EMAIL);
	// console.log(envs);
}
