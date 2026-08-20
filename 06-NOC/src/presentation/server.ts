import { envs } from "../config/plugins/envs.ts";
import { CheckMultipleServices } from "../domain/useCases/checks/check-multiple-service.use-case.ts";
import { CheckService } from "../domain/useCases/checks/check-service.use-case.js";
import { SendEmailLogs } from "../domain/useCases/email/send-email-logs.use-case.ts";
import { FileSystemDataSource } from "../infrastructure/datasources/file-system.datasource.ts";
import { MongoLogDatasource } from "../infrastructure/datasources/mongo-log.datasource.ts";
import { PostgresLogDatasource } from "../infrastructure/datasources/postgres-log.datasource.ts";
import { LogRepositoryImplementation } from "../infrastructure/repositories/log.repository.impl.js";
import { CronService } from "./cron/cron-service.js";
import { NodemailerEmailService } from "./email/email.service.ts";

// instancias de las implementaciones -> para una única implementación
const logRepository = new LogRepositoryImplementation(
	/* 
	esto se podría cambiar por los distintos proveedores donde se guarden los logs como:
		new postgreSQLDatasource()
		new mondoDBDatasource()
		new oracleDatasource()
	
	*/
	// new FileSystemDataSource(),

	// con las adaptaciones, simplemente sería quitar el filysystemdatasource
	// y colocar tu nuevo lugar par alos logs y así para todas las bases que quiera
	//tener y que complan mi LogDatasource
	// new MongoLogDatasource(),

	new PostgresLogDatasource(),
);

/*
voy a crear un logRepositoryIMplementation para cada uno de los lugares donde se 
va a guardar los logs para así llamar al que quiera o en el caso de multiple, a los 3
*/
const fsLogRepository = new LogRepositoryImplementation(
	new FileSystemDataSource(),
);
const mongoLogRepository = new LogRepositoryImplementation(
	new MongoLogDatasource(),
);
const postgresLogRepository = new LogRepositoryImplementation(
	new PostgresLogDatasource(),
);

export class ServerApp {
	// pones static para que no haga falta hacer la instancia
	// y una constante de la clase para poder acceder a dicho método
	public static start() {
		console.log("Server started...");
		// console.log(envs.MAILER_EMAIL_KEY);

		/**
		 código de las cron
		 */
		CronService.createJob("*/5 * * * * *", () => {
			// const url = "https://google.com";
			const url = "https://c12z.io";
			new CheckMultipleServices( // para el mutlple
				// new CheckService(
				[fsLogRepository, mongoLogRepository, postgresLogRepository], // para el múltiple ya que necesita un arreglo
				// logRepository,
				// inyecto estas 2 pq le he dicho que tengo que tener l0s 2 callbacks
				() => console.log("success"), // no recibe nada
				(error) => {
					// recibe el mensaje que yo quiero (o el de error)
					console.log(error);
				},
			).execute(url);
			// ).execute("https://c12z.io");
			// new CheckService().execute("http://localhost:3000/posts");
		});

		/**
		Código de email send

		const emailService = new NodemailerEmailService({
			mailerEmail: envs.MAILER_EMAIL,
			mailerKey: envs.MAILER_EMAIL_KEY,
			mailerService: envs.MAILER_SERVICE,
		});
		const sendEmailLogs = new SendEmailLogs(emailService, logRepository);

		sendEmailLogs.execute(envs.MAILER_EMAIL);
		*/
	}
}
