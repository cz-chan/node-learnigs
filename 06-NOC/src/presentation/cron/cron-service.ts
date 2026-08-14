import { CronJob } from "cron";

export type CronTime = string | Date;
export type OnTick = () => void;

export class CronService {
	// en clean code, cuando tienes 3 o más argumentos que recibe la función,
	// es momento de pasarle un objeto con dichos argumentos y no argumentos sueltos
	// por eso se han creado los types y no interfaces
	// (son más para objetos que para elementos sueltos)
	static createJob(cronTime: CronTime, onTick: OnTick) {
		const job = new CronJob(cronTime, onTick);

		job.start();

		// return job;
	}
}
