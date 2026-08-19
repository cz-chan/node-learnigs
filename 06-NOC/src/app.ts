import { PrismaPg } from "@prisma/adapter-pg";
import { envs } from "./config/plugins/envs.ts";
import { PrismaClient } from "../generated/prisma/client.ts";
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

	/**
	 prisma 

	 // prisma 7 ya no trae driver propio (PrismaClient({tu_objeto})):
	 // hay que pasarle un adapter con la conexión
	 // esto se puede sacar de:  .claude/skills/prisma-upgrade-v7
	 const adapter = new PrismaPg({ connectionString: envs.POSTGRES_URL });
	 const prisma = new PrismaClient({ adapter });
 
	 const newLog = await prisma.logModel.create({
		 data: {
			 level: "MEDIUM",
			 message: "Test message from prisma",
			 origin: "app.ts",
		 },
	 });
	 console.log(newLog);
 
	 // para leer la db de prisma
	 const readPrismaLogs = await prisma.logModel.findMany(
		 // para filtras es tan sencillo como:
		 {
			 where: {
				 level: "MEDIUM",
			 },
		 },
	 );
	 console.log(readPrismaLogs);
	 */

	ServerApp.start();
	// console.log(envs.PORT);
	// console.log(envs.MAILER_EMAIL);
	// console.log(envs);
}
