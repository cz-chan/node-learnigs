import { getOriginFileName } from "../../../config/helpers/origin.ts";
import { envs } from "../../../config/plugins/envs.ts";

import type { EmailService } from "../../services/email.service.ts"; // tiene que escucharlo de /domain, no de /presentation porque estaríamos rompiendo la estructura y la regla de dependencias
import type { LogRepository } from "../../repository/log.repository.ts";

import { LogEntity, LogSeverityLevel } from "../../entities/log.entity.ts";

/**
 * este send-email-logs.use-case.ts SOLO puede importar elementos que estén dentro
 * del domain (o elementos transversales a la app como es el config) pero NO puede
 * escuchar nada de infrastructure o presentation pero estas sí pueden oírle
 */

const originFileName = getOriginFileName(import.meta.filename);

export interface SendEmailLogsUseCase {
	// necesito poder enviarle a uno o varios email
	execute(to: string | string[]): Promise<boolean>;
}
export class SendEmailLogs implements SendEmailLogsUseCase {
	constructor(
		private readonly emailService: EmailService,
		private readonly logRepository: LogRepository,
	) {}

	async execute(to: string | string[]): Promise<boolean> {
		// normalizo el array to para por separar por comas si viene más de un email
		const emailTo = Array.isArray(to) ? to : [to];

		try {
			const sent = await this.emailService.sendEmail({
				to: emailTo,
				subject: "Logs del servidor",
				from: envs.MAILER_EMAIL,
				htmlBody: `
              <h3>Logs de sistema - NOC</h3>
              <p>Ver logs adjuntos</p>
      `,
				attachments: [
					{ filename: "all-logs.log", path: "./logs/all-logs.log" },
					{ filename: "medium-logs.log", path: "./logs/medium-logs.log" },
					{ filename: "high-logs.log", path: "./logs/high-logs.log" },
				],
			});

			// compruebo que el email se haya enviado, si no se ha enviado, salta el throw y pasa al catch con el error
			if (!sent) throw new Error("Email log not sent");

			// si el email se envia, se crea el log
			const log = new LogEntity({
				level: LogSeverityLevel.low,
				origin: originFileName,
				message: `The email was sent to ${emailTo.join(", ")}`,
			});
			this.logRepository.saveLog(log);

			return true;
		} catch (error) {
			const errorMessage = `The email to ${emailTo} was not sent. The error was: ${error}`;
			const errorLog = new LogEntity({
				level: LogSeverityLevel.high,
				origin: originFileName,
				message: errorMessage,
			});
			this.logRepository.saveLog(errorLog);

			return false;
		}
	}
}
