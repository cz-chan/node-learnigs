import { jest } from "@jest/globals";
import type {
	EmailService,
	SendEmailOptions,
} from "../../../../src/domain/services/email.service.ts";
import type { LogRepository } from "../../../../src/domain/repository/log.repository.ts";
import { SendEmailLogs } from "../../../../src/domain/useCases/email/send-email-logs.use-case.ts";
import type { NodemailerEmailService } from "../../../../src/presentation/email/email.service.ts";
import { envs } from "../../../../src/config/plugins/envs.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../../../src/domain/entities/log.entity.ts";
import { getOriginFileName } from "../../../../src/config/helpers/origin.ts";

describe("send-email-log.use-case", () => {
	// como vamos a simular funciones y sus llamadas, necesitamos resetear cada una de ellas
	beforeEach(() => {
		jest.clearAllMocks();
	});

	/**
	 * Esto que estaba haciendo yo estaba mal porque:
	 * 
			const testEmail: SendEmailOptions = {
				htmlBody: `<h1>Hola Mundo</h1>`,
				subject: "Hola mundo desde test",
				to: "test@google.com",
				from: "test2@google.com",
				attachments: [
					{ filename: "all-logs.log", path: "./logs/all-logs.log" },
					{ filename: "high-logs.log", path: "./logs/high-logs.log" },
				],
			};
		
			const mockEmailService = jest.fn<EmailService["sendEmail"]>();
			const mockLogRepository = {
				saveLog: jest.fn<LogRepository["saveLog"]>(),
				getLogs: jest.fn<LogRepository["getLogs"]>(),
			};
	*/

	// nuestro mock es de tipo NodemailerEmailService y solo llama a sendEmail
	const mockEmailService = {
		sendEmail: jest
			.fn<NodemailerEmailService["sendEmail"]>()
			.mockResolvedValue(true),
	};

	const mockLogRepo: LogRepository = {
		saveLog: jest.fn<LogRepository["saveLog"]>(),
		getLogs: jest.fn<LogRepository["getLogs"]>(),
	};

	const mockSentEmial = new SendEmailLogs(
		// le digo que es de tipo as EmailService para no implementar todo el NodemailerEmailService
		mockEmailService as EmailService,
		mockLogRepo,
	);

	const logType = {
		origin: getOriginFileName(import.meta.filename),
		level: LogSeverityLevel.low,
		message: expect.any(String),
		createdAt: expect.any(Date),
	};

	it("should be sent the email and save the log", async () => {
		const resolve = await mockSentEmial.execute(envs.MAILER_EMAIL);

		expect(resolve).toBe(true);

		expect(mockEmailService.sendEmail).toHaveBeenCalledTimes(1);
		expect(mockLogRepo.saveLog).toHaveBeenCalledWith(
			expect.objectContaining(logType),
		);
	});

	it("should accept an array of emails", async () => {
		const resolve = await mockSentEmial.execute([
			envs.MAILER_EMAIL,
			envs.MAILER_EMAIL,
		]);

		expect(resolve).toBe(true);
		expect(mockEmailService.sendEmail).toHaveBeenCalledTimes(1);
		expect(mockLogRepo.saveLog).toHaveBeenCalledWith(
			expect.objectContaining(logType),
		);
	});

	it("should log in case of error", async () => {
		mockEmailService.sendEmail.mockResolvedValue(false);

		const resolve = await mockSentEmial.execute(envs.MAILER_EMAIL);

		expect(resolve).toBe(false);

		expect(mockEmailService.sendEmail).toHaveBeenCalledTimes(1);
		expect(mockLogRepo.saveLog).toHaveBeenCalledWith(
			expect.objectContaining({ ...logType, level: LogSeverityLevel.high }),
		);
	});
});
