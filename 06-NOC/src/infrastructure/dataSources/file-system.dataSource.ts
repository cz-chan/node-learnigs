import fs, { existsSync } from "node:fs";

import type { LogDatasource } from "../../domain/dataSource/log.datasource.ts";
import {
	LogEntity,
	LogSeverityLevel,
} from "../../domain/entities/log.entity.ts";

export class FileSystemDataSource implements LogDatasource {
	private readonly logPath = "logs/";
	private readonly allLogsPath = "logs/all-logs.log";
	private readonly mediumLogsPath = "logs/medium-logs.log";
	private readonly highLogsPath = "logs/high-logs.log";

	constructor() {
		// esto sirva para que en el momento que se use el FileSystemDataSource
		// compruebe que existe el path, sino, lo crea
		this.createLogFiles();
	}

	// mecanismo que se asegura que los .log existen ⬇️ y es private pq solo lo quiero aquí
	private createLogFiles = () => {
		if (!fs.existsSync(this.logPath)) {
			fs.mkdirSync(this.logPath);
		}

		// manera elegante de crear los paths si no existen en vez de hacerlo de uno en uno
		[this.allLogsPath, this.mediumLogsPath, this.highLogsPath].forEach(
			(path) => {
				if (fs.existsSync(path)) return;
				fs.writeFileSync(path, "");
			},
		);
	};

	async saveLog(newLog: LogEntity): Promise<boolean | void> {
		const logAsJSON = `${JSON.stringify(newLog)}\n`; // paso el log a JSON

		/* 
    appendFileSync añade una única línea al final, no lee todo el archivo
    esta línea siempre va a estar porque siempre vamos a añadir el log aquí, 
    independientemente de qué severidad tenga el log.
    */
		fs.appendFileSync(this.allLogsPath, logAsJSON);

		// if (newLog.level === LogSeverityLevel.low) return;

		// if (newLog.level === LogSeverityLevel.medium) {
		// 	fs.appendFileSync(this.mediumLogsPath, logAsJSON);
		// } else {
		// 	fs.appendFileSync(this.highLogsPath, logAsJSON);
		// }

		// forma más elegande de tener los logs y no tanto if-else-if
		switch (newLog.level) {
			case LogSeverityLevel.low:
				/*
        aquí hacemos return porque los logs con level === low, van siempre a allLogsPath 
				que hemos asignado arriba y aunque los demás tb, queremos tener una carpeta 
				segmentando los logs mid y high
				*/
				return;
			case LogSeverityLevel.medium: {
				fs.appendFileSync(this.mediumLogsPath, logAsJSON);
			}
			case LogSeverityLevel.high: {
				fs.appendFileSync(this.highLogsPath, logAsJSON);
			}
			default: {
				return;
			}
		}
	}

	private getLogFromFile = (path: string): LogEntity[] => {
		const content = fs.readFileSync(path, "utf-8");

		// para evitar posibles errores con el fromJSON, si el content es "",
		// le pasamos un arreglo para que no pete la app por culpa de ese parseo de JSON que no existe
		if (content === "") return [];

		// todas las líneas contienen un '\n' que hace salto de línea por lo que podemos partir por ahí
		const stringLogs = content
			.split("\n")
			.filter((log) => log !== "")
			.map((log) => LogEntity.fromJSON(log));

		// forma corta -> lo que regresa del map se lo manda a la función fromJSON
		// const stringLogs = content.split("\n").map(LogEntity.fromJSON);

		return stringLogs;
	};

	// guardado de los logs en la carpeta del fileSystem de los logs
	async getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]> {
		switch (severityLevel) {
			case LogSeverityLevel.low:
				return this.getLogFromFile(this.allLogsPath);

			case LogSeverityLevel.medium:
				return this.getLogFromFile(this.mediumLogsPath);

			case LogSeverityLevel.high:
				return this.getLogFromFile(this.highLogsPath);

			default:
				throw new Error(`${severityLevel} not implemented yet.`);
		}
	}
}
