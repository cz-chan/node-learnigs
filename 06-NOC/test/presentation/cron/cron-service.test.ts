import { jest } from "@jest/globals";
import {
	CronService,
	type OnTick,
} from "../../../src/presentation/cron/cron-service.ts";

describe("cron-service", () => {
	// si usamos más de un test simpre necesitas el jest.clearAllMock
	const mockTick = jest.fn<OnTick>();

	it("should create a job", (done) => {
		const theJob = CronService.createJob("* * * * * *", mockTick);

		setTimeout(() => {
			expect(mockTick).toHaveBeenCalledTimes(2);
			// 2 veces porque el tick se ejecuta cada segundo y le he puesto un timeout de 2

			theJob.stop();
			done();
		}, 2000);
	});
});
