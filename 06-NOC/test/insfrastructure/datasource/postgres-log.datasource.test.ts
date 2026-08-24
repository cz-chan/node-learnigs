import { prisma } from "../../../src/data/postgresql/init.postgres.ts";
import { PostgresLogDatasource } from "../../../src/infrastructure/datasources/postgres-log.datasource.ts";
import {
	LogSeverityLevel,
	type LogEntity,
} from "../../../src/domain/entities/log.entity.ts";
import { getOriginFileName } from "../../../src/config/helpers/origin.ts";

describe("postgres-log.datasource", () => {
	// limpio la db de los logs del testing para que no haya interferencias ya que deben ser atómicas
	afterEach(async () => {
		await prisma.logModel.deleteMany();
	});
	// yt después de borrar todo, me desconecto
	afterAll(async () => {
		await prisma.$disconnect();
	});

	// creo la instancia junto con el logType que va a recibir
	const postgresLogDatasource = new PostgresLogDatasource();
	const logType: LogEntity = {
		origin: getOriginFileName(import.meta.filename),
		level: LogSeverityLevel.low,
		message: "test message",
		createdAt: new Date(),
	};

	it("should create a log", async () => {
		// primero guardamos un log en la base de datos para que no de error
		await postgresLogDatasource.saveLog(logType);

		// mapeamos la db buscando ese log
		const dbLogFind = await prisma.logModel.findMany();

		expect(dbLogFind.length).toBe(1);
		expect(dbLogFind[0]?.message).toBe(logType.message);
	});

	it("should get log", async () => {
		// necesitamos volver a creaer el log ya que estamos reseteando la db por cada prueba
		await postgresLogDatasource.saveLog(logType);

		// cogemos el log
		const dbLogFind = await prisma.logModel.findMany();

		expect(dbLogFind.length).toBe(1); // solo hay un log por lo qeu get uno solo
	});
});
