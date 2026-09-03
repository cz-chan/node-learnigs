import nodemailer, { type Transporter } from "nodemailer";
import type { SendEmailOpt } from "../../domain/interfaces/services/email.interface.ts";

export class EmailService {
	// para evitar dependencias ocultas
	private readonly mailerService: string;
	private readonly mailerEmail: string;
	private readonly mailerSecretKey: string;

	// necesario para el transporte de las dependencias
	private transporter: Transporter;

	constructor(
		mailerService: string,
		mailerEmail: string,
		mailerSecretKey: string,
	) {
		this.mailerService = mailerService;
		this.mailerEmail = mailerEmail;
		this.mailerSecretKey = mailerSecretKey;
		this.transporter = nodemailer.createTransport({
			service: mailerService,
			auth: {
				user: mailerEmail,
				pass: mailerSecretKey,
			},
		});
	}

	public async sendEmail(options: SendEmailOpt): Promise<boolean> {
		const { to, from, subject, htmlBody, attachments = [] } = options;

		try {
			const sentInfo = await this.transporter.sendMail({
				to: to,
				from: from ?? this.mailerEmail,
				subject: subject,
				html: htmlBody,
				attachments: attachments ?? [], // resuelve el problema de null o undefined
			});

			// console.log(sentInfo);

			return true;
		} catch (error) {
			console.error(error);
			return false;
		}
	}
}
