import { SeverityLevel } from "../../../generated/prisma/enums.ts";
import { prisma } from "../../data/postgresql/init.postgres.ts";
import type { LogDatasource } from "../../domain/dataSource/log.datasource.ts";
import {
	LogEntity,
	type LogSeverityLevel,
} from "../../domain/entities/log.entity.ts";

// constante para hacer el level compatible
const serverityEnumAdapter = {
	low: SeverityLevel.LOW,
	medium: SeverityLevel.MEDIUM,
	high: SeverityLevel.HIGH,
};

const severityEnumAdapterToLowercase = {
	[SeverityLevel.LOW]: "low",
	[SeverityLevel.MEDIUM]: "medium",
	[SeverityLevel.HIGH]: "high",
};

export class PostgresLogDatasource implements LogDatasource {
	async saveLog(log: LogEntity): Promise<boolean | void> {
		const levelAdapter = serverityEnumAdapter[log.level];

		const newLog = await prisma.logModel.create({
			data: {
				/*
        el único elemento que no es compatible es el level ya que se hizo UPPERCASE
        por lo que si quiero pasarle todo tal cual, puede desestructurar el log con
        ...log y pasarle una custom const con el severity validado para que sea
        aceptado por el LogEntity que es nuestra fuente de la verdad
        */
				...log,
				level: levelAdapter,
			},
		});
	}
	async getLogs(severityLevel: LogSeverityLevel): Promise<LogEntity[]> {
		const level = serverityEnumAdapter[severityLevel];

		const dbLog = await prisma.logModel.findMany({
			where: { level },
		});

		return dbLog.map((dbLog) =>
			LogEntity.fromObject({
				...dbLog,
				level: severityEnumAdapterToLowercase[dbLog.level],
				// he necesitado crear un adaptador para que los tests pasen ya que solo permite lowercase
			}),
		);
	}
}
