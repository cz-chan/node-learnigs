/*
LogEntity = la forma que tiene un log DENTRO de mi aplicación.

Ojo: no es "el log tal y como lo guarda Mongo" ni "la línea del fichero .log".
Es una representación neutral, independiente del almacenamiento.

Cada datasource se encarga de traducir:
	fichero .log  -> LogEntity
	documento Mongo -> LogEntity
	fila de Postgres -> LogEntity

Gracias a eso, el resto de la app (casos de uso) siempre trabaja con LogEntity
y nunca se entera de dónde vino el dato.
*/

export enum LogSeverityLevel {
	low = "low",
	medium = "medium",
	high = "high",
}

export class LogEntity {
	public level: LogSeverityLevel;
	public message: string;
	public createdAt: Date;

	constructor(message: string, level: LogSeverityLevel) {
		this.message = message;
		this.level = level;
		this.createdAt = new Date();
	}
}
