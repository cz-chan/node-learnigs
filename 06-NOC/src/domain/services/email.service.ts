/**
 * Este es el CONTRATO que consumen TODOS los email senders que tenga. Ahora es solo
 * gmail pero podría ser otros proveedores como Resend y TODOS deberían compartir las
 * mismas expectativas: el que envía, el/los que recibe/n, el subject, el cuerpo del
 * email y los attachments si los hubiere.
 */

export interface SendEmailOptions {
	to: string | string[];
	// el from es configuración, no negocio porque el remitente sale de las envs.MAILER_EMAIL pero puede ser adaptado por otros proveedores
	from?: string;
	subject: string;
	htmlBody: string; // no puede ser tipo HTMLElement porque el html del transporter es string
	attachments?: Attachment[];
}

export interface Attachment {
	filename: string;
	path: string;
}

// la clase que todo email provider debe tener/obedecer
export abstract class EmailService {
	abstract sendEmail(options: SendEmailOptions): Promise<boolean>;
}
