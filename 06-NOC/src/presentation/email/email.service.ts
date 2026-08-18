import nodemailer, { type Transporter } from "nodemailer";
import { envs } from "../../config/plugins/envs.ts";
import type {
	EmailService,
	SendEmailOptions,
} from "../../domain/services/email.service.ts";

// interfaz para eliminar las dependencias ocultas y decirle qué es lo que hace falta
export interface NodemailerOptions {
	mailerService: string;
	mailerEmail: string;
	mailerKey: string;
}

export class NodemailerEmailService implements EmailService {
	/* 
	sin el constructor, y el método transporter al llamar al NodemailerEmailService 
	se crean dependencias ocultas	ya que al no tener que pasarle nada, parece que 
	no le hace falta nada. Sin embargo, comoestá construida el transport, 
	sí hay que pasarle las envs para que Nodemailer funcione.

	Para eso, esa variable private debería dejar de existir y en su defecto, 
	pasarlas por el constructor
	*/

	// declaración del transporter que hay que mandar en el constructor y es private
	// pq no queremos que nadie de fuera toque el trnsporter
	private transporter: Transporter;

	constructor(private readonly options: NodemailerOptions) {
		this.transporter = nodemailer.createTransport({
			// le decimos que el transporter es el que necesita las options para funcionar
			service: options.mailerService,
			auth: {
				user: options.mailerEmail,
				pass: options.mailerKey,
			},
		});
	}

	// con esto, creas dependencias ocultas ya que le pasas en la propia clase las dependencias
	// private transporter = nodemailer.createTransport({
	// 	service: envs.MAILER_SERVICE,
	// 	auth: {
	// 		user: envs.MAILER_EMAIL,
	// 		pass: envs.MAILER_EMAIL_KEY,
	// 	},
	// 	from: envs.MAILER_EMAIL,
	// });

	async sendEmail(options: SendEmailOptions): Promise<boolean> {
		const { from, htmlBody, subject, to, attachments = [] } = options;

		try {
			const sentInfo = await this.transporter.sendMail({
				to: to,
				/**
				 * tengo el from porque si algún día se implementa un email tipo, puede ser que
				 * en la estructura de este tengo un sender que no sea el que está en las envs o que
				 * cambie
				 */
				from: from ?? envs.MAILER_EMAIL,
				subject: subject,
				html: htmlBody,
				attachments: attachments,
			});

			console.log(sentInfo);

			return true;
		} catch (error) {
			console.error(error);
			return false;
		}
	}
}
