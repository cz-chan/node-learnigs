import type { LogDatasource } from "../../domain/dataSource/log.datasource.js";
import type {
	LogEntity,
	LogSeverityLevel,
} from "../../domain/entities/log.entity.js";
import type { LogRepository } from "../../domain/repository/log.repository.js";

/**
 * este LogRepositoryImplementation es la implementación concreta del contrato LogRpository.
 * Rol de la arquitectura:
 * 
 * caso de uso  →  LogRepository (abstracto, domain)
                      ↑ implements
              LogRepositoryImplementation (infrastructure)  ← esta clase
                      ↓ delega
              LogDatasource (abstracto, domain)
                      ↑ implements
              FileSystemDatasource / MongoDatasource / 
 */
export class LogRepositoryImplementation implements LogRepository {
	constructor(
		// lo recibo como argumento y lo establezco a la propiedad (inyec. de depen.)
		private readonly logDatasource: LogDatasource,
	) {}

	saveLog(log: LogEntity): Promise<boolean | void> {
		return this.logDatasource.saveLog(log);
	}
	async getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]> {
		return this.logDatasource.getLogs(severityLevel);
	}
}
