/**
 * no creamos un nuevo LogDatasource en el domain porque esto ya está creado.
 *
 * Este datasource es el main que todos los datasources deben seguir, indistintamente
 * de qué tecnología uses. Es una clase ABSTRACTA que establece las REGLAS.
 */

import { LogMongooseModel } from "../../data/mongodb/models/log.model.ts";
import type { LogDatasource } from "../../domain/dataSource/log.datasource.ts";
import {
	LogEntity,
	type LogSeverityLevel,
} from "../../domain/entities/log.entity.ts";

export class MongoLogDatasource implements LogDatasource {
	async saveLog(log: LogEntity): Promise<boolean | void> {
		const newLog = await LogMongooseModel.create(log);
		// la instrucción de arriba lo crea y guarda a la vez, pero si no te fias, puedes hacer:
		// await newLog.save();
		console.log("Mongo log created:", newLog.id);
	}
	async getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]> {
		const logs = await LogMongooseModel.find({
			level: severityLevel,
		});

		return logs.map((mongoLog) => LogEntity.fromObject(mongoLog));

		/*
		esto sería lo mismo que el de arriba pòrque si la única función del map es pasar 
		los argumentos EN EL MISMO orde a una función interna, podemos mandar únicamente 
		la función aunque siempre hay que priorizr la legibilidad
		*/
		// return logs.map( LogEntity.fromObject );
	}
}
