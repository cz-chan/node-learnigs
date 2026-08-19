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
// de acuerdo a clean code, cunado hay 3 o más argumentos por función, debería llamar a un objeto

export enum LogSeverityLevel {
	low = "low",
	medium = "medium",
	high = "high",
}

export interface LogEntityOpt {
	level: LogSeverityLevel;
	message: string;
	origin: string;
	createdAt?: Date;
}

export class LogEntity {
	public level: LogSeverityLevel;
	public message: string;
	public createdAt: Date;
	public origin: string;

	constructor(options: LogEntityOpt) {
		const { level, message, origin, createdAt = new Date() } = options;
		this.message = message;
		this.level = level;
		this.createdAt = new Date();
		this.origin = origin;
	}

	// 'factory constructor' para creación de los elementos del .log en formato JSON (.parse)
	static fromJSON = (json: string): LogEntity => {
		const { message, level, createdAt, origin } = JSON.parse(json);

		// el message siempre debe incluir algo, no vale un estring vacio, "" -> tb daría error
		if (!message) throw new Error("Message is required");
		if (!origin) throw new Error("Origin is required");

		// de esta forma comparamos el tipo de dato que vuelve si contiene algúno de los enums
		if (!Object.values(LogSeverityLevel).includes(level))
			throw new Error("The level can only be 'low', 'medium' or 'high'.");

		// validamos la fecha ya parseada porque sino dará error
		const date = new Date(createdAt);
		if (isNaN(date.getTime()))
			throw new Error("createdAt is not a valid date.");

		const log = new LogEntity({
			message: message,
			level: level,
			createdAt: createdAt,
			origin: origin,
		});
		log.createdAt = date;
		return log;
	};

	// esto es para satisfacer los logs a y desde Mongo y Mongoose (es un objeto, no un json)
	static fromObject = (object: { [key: string]: any }): LogEntity => {
		const { message, level, createdAt, origin } = object;

		// validaciones de errores
		if (!message) throw new Error("Message is required");
		if (!origin) throw new Error("Origin is required");

		if (!Object.values(LogSeverityLevel).includes(level))
			throw new Error("The level can only be 'low', 'medium' or 'high'.");
		const date = new Date(createdAt);
		if (isNaN(date.getTime()))
			throw new Error("createdAt is not a valid date.");

		const log = new LogEntity({
			message: message,
			level: level,
			createdAt: createdAt,
			origin: origin,
		});
		log.createdAt = date;
		return log;
	};
}
