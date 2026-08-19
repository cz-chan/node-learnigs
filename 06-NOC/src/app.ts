import { envs } from "./config/plugins/envs.ts";
import { MongoDB } from "./data/mongodb/init.mongo.ts";
import { LogMongooseModel } from "./data/mongodb/models/log.model.ts";
import { ServerApp } from "./presentation/server.ts";

(async () => {
	main();
})();

// la hago async para poder esperar a la conexión de mongo
async function main() {
	// esta línea (cadena de conexión) siempre la necesito si quiero usar mongo
	// ya que son las credenciales
	await MongoDB.connect({
		mongoURL: envs.MONGO_URL,
		dbName: envs.MONGO_DB_NAME,
	});
	/*
	 app de mongo
	 // crear una colección (equivale a tabla en sql) y un registro (equivale a una row)
	 const newLog = await LogMongooseModel.create({
		 message: "test message from mongoose",
		 origin: "app.ts",
		 level: "low",
		 // createdAt no es required
	 });
 
	 await newLog.save();
	 console.log(newLog);
	
	 // para obtener todas las entradas de mongo con .find:
	 // const allLogs = await LogMongooseModel.find();
	 // console.log(allLogs);
	 */

	// ServerApp.start();
	// console.log(envs.PORT);
	// console.log(envs.MAILER_EMAIL);
	// console.log(envs);
}
