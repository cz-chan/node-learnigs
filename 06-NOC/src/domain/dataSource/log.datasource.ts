/*
LogDatasource = el CONTRATO de cómo se accede al almacenamiento.

`abstract` hace dos cosas:
	1. impide crear instancias directas (new LogDatasource() -> error)
	2. obliga a que quien la extienda implemente estos métodos sí o sí

Cada implementación concreta de esta clase es UN almacenamiento distinto:

	class FileSystemDatasource extends LogDatasource {}  -> escribe en logs/low.log
	class MongoDatasource      extends LogDatasource {}  -> LogModel.create(...)
	class PostgresDatasource   extends LogDatasource {}  -> INSERT INTO logs...

Todas se comportan igual por fuera (mismos métodos, mismas firmas) aunque por
dentro hagan cosas totalmente diferentes.

>>> Esta es la capa que MÁS crece: cada vez que quiera una fuente de datos nueva,
	añado una implementación aquí. El contrato de arriba no se toca.
*/

import type { LogEntity, LogSeverityLevel } from "../entities/log.entity.js";

export abstract class LogDatasource {
	abstract saveLog(log: LogEntity): Promise<boolean | void>;
	abstract getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]>;
}
