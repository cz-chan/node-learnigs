/**
 * caso de uso para usar TODOS los sevicios de golpe
 */

import { getOriginFileName } from "../../../config/helpers/origin.ts";
import { LogEntity, LogSeverityLevel } from "../../entities/log.entity.ts";
import type { LogRepository } from "../../repository/log.repository.ts";

export const originFileName = getOriginFileName(import.meta.filename);

export interface CheckMultipleServicesUseCase {
	execute(url: string): Promise<boolean>;
}

export type SuccessCallback = () => void;
export type ErrorCallback = (error: string) => void;

export class CheckMultipleServices implements CheckMultipleServicesUseCase {
	constructor(
		/* 
		La única diferencia con el check-service.use-case.ts es que este logRepository
		tiene que recibir un array ya que tiene que poder enviar a más de un proveedor
    */
		private readonly logRepositories: LogRepository[],
		private readonly successCallback: SuccessCallback,
		private readonly errorCallback: ErrorCallback,
	) {}

	// este método es para poder pasar el conjunto de logs como un log
	private callLogs(log: LogEntity) {
		this.logRepositories.forEach((logRepo) => {
			logRepo.saveLog(log);
		});
	}

	public async execute(url: string): Promise<boolean> {
		try {
			const req = await fetch(url);
			// req.ok;
			if (!req.ok) {
				throw new Error(`Error on check service ${url}`);
			}

			const log = new LogEntity({
				message: `Service ${url} working`,
				level: LogSeverityLevel.low,
				origin: originFileName,
			});
			this.callLogs(log); // cambio
			this.successCallback();

			return true;
		} catch (err) {
			const errorMessage = `${url} is not ok. ${err}`;
			const log = new LogEntity({
				message: errorMessage,
				level: LogSeverityLevel.high,
				origin: originFileName,
			});
			this.callLogs(log); // cambio

			this.errorCallback(`${err}`);
			return false;
		}
	}
}
