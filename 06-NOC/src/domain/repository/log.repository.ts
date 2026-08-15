/*
LogRepository = el CONTRATO que consume el RESTO de la aplicación (los casos de uso).

Es idéntico al LogDatasource a nivel de firma la diferencia está en QUIÉN habla con quién:

	caso de uso  ->  LogRepository  ->  LogDatasource  ->  fichero / Mongo / Postgres

El caso de uso SOLO conoce LogRepository. Nunca importa un datasource.

La implementación del repository no sabe guardar nada: recibe un datasource por
constructor y le delega (inyección de dependencias):

	export class LogRepositoryImpl extends LogRepository {
		constructor(private readonly logDatasource: LogDatasource) { super(); }

		saveLog(log: LogEntity) { return this.logDatasource.saveLog(log); }
		getLogs(sev: LogSeverityLevel) { return this.logDatasource.getLogs(sev); }
	}

>>> EL PUNTO CLAVE: cambiar de base de datos es UNA línea, y nadie más se entera.

	const logRepository = new LogRepositoryImpl( new FileSystemDatasource() );
	const logRepository = new LogRepositoryImpl( new MongoDatasource() );

Entonces, ¿para qué la capa extra si hoy es un passthrough?
Porque el repository es la "política" y el datasource la "fuente". Cuando quiera
guardar en Mongo Y en fichero a la vez, cachear, o reintentar, eso vive aquí,
sin ensuciar ningún datasource ni ningún caso de uso.

Resumen de qué se toca:
	- LogRepositoryImpl -> casi nunca cambia
	- LogDatasource     -> aquí van añadiéndose implementaciones nuevas
*/

import type { LogEntity, LogSeverityLevel } from "../entities/log.entity.js";

export abstract class LogRepository {
	abstract saveLog(log: LogEntity): Promise<boolean | void>;
	abstract getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]>;
}
