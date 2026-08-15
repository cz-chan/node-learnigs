import { error } from "node:console";
import { CheckService } from "../domain/useCases/checks/check-service.use-case.js";
import { CronService } from "./cron/cron-service.js";

export class ServerApp {
	// pones static para que no haga falta hacer la instancia
	// y una constante de la clase para poder acceder a dicho método
	public static start() {
		console.log("Server started...");

		CronService.createJob("*/5 * * * * *", () => {
			const url = "https://google.com";
			new CheckService(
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
	}
}
