import { CronService } from "./cron/cron-service.js";

export class ServerApp {
	// pones static para que no haga falta hacer la instancia
	// y una constante de la clase para poder acceder a dicho método
	public static start() {
		console.log("Server started...");

		CronService.createJob("*/5 * * * * *", () => {
			console.log("5 seconds");
		});
	}
}
