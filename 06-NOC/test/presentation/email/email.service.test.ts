import { envs } from "../../../src/config/plugins/envs.ts";
import type { SendEmailOptions } from "../../../src/domain/services/email.service.ts";
import {
	NodemailerEmailService,
	type NodemailerOptions,
} from "../../../src/presentation/email/email.service.ts";

describe("email.service", () => {
	// yo he eliminado las variables ocultas para poder hacer mejor los tests y seguir buenas prácticas
	const authMailerOpt: NodemailerOptions = {
		mailerService: envs.MAILER_SERVICE,
		mailerEmail: envs.MAILER_EMAIL,
		mailerKey: envs.MAILER_EMAIL_KEY,
	};
	const mailFackeOption: SendEmailOptions = {
		to: "test@google.com",
		subject: "test subject",
		htmlBody: "<h1>Hola desde Test</h1>",
	};

	const newEmailService = new NodemailerEmailService(authMailerOpt);

	it("should not sent email", async () => {
		// está bien que falle porque no se debe subir NUNCA credenciales reales
		const emailSent = await newEmailService.sendEmail(mailFackeOption);

		expect(emailSent).toBeFalsy();
	});

	// si cambias las .env.test por las reales SÍ sale true!
});
