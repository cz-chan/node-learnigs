import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileSystemDataSource } from "../../../src/infrastructure/datasources/file-system.datasource.ts";
import { getOriginFileName } from "../../../src/config/helpers/origin.ts";
import { LogSeverityLevel } from "../../../src/domain/entities/log.entity.ts";

/* 
	__dirname/__filename no existen en ESM: los inyecta el wrapper de CommonJS,
  y este proyecto es ESM ("type": "module"). Aquí se reconstruyen a mano desde
	import.meta.url, que es lo único que ESM expone como referencia al propio módulo.
*/
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe("file-system.datasource", () => {
	/*
	 la carpeta log puede estar o no; si no está, dará un error pero para ello necesito
	 crear un path (o tenerlo localizado) y este siempre va a depender de dónde te 
	 encuentres ya qeu la maquina 1 puede no ser igual que la 2 por lo que tengo qeu crearme
	 una variable que dependa del "__dirname", una constante de node que dice donde está parado 
	 el archivo el cual la está llamando, es decir, este mismo archivo
	*/
	const logPath = path.join(__dirname, "../../../logs");
	// console.log({ logPath });

	beforeEach(() => {
		// recursivo por si hay más de un folder y forzarlo por si da error (ojo con el comando force)
		fs.rmSync(logPath, { recursive: true, force: true });
	});

	const logType = {
		origin: getOriginFileName(import.meta.filename),
		level: LogSeverityLevel.low,
		message: "message from test",
		createdAt: new Date(),
	};

	it("should create log files if they do not exists", () => {
		//llamamos de primeras el FileSystemDatasource para que se cree
		new FileSystemDataSource();

		const files = fs.readdirSync(logPath);
		// console.log(files); ->  [ 'all-logs.log', 'high-logs.log', 'medium-logs.log' ]

		expect(files).toEqual(["all-logs.log", "high-logs.log", "medium-logs.log"]);
	});

	it("should save a log in logs-all.log", () => {
		const logDatasource = new FileSystemDataSource();

		logDatasource.saveLog(logType);
		const allLogs = fs.readFileSync(`${logPath}/all-logs.log`, "utf-8");

		expect(allLogs).toContain(JSON.stringify(logType));
	});
	it("should save a log in logs-all.log and medium-logs.log", () => {
		const logDatasource = new FileSystemDataSource();

		const mediumLogType = {
			...logType,
			level: LogSeverityLevel.medium,
		};

		logDatasource.saveLog(mediumLogType);
		const allLogs = fs.readFileSync(`${logPath}/all-logs.log`, "utf-8");
		const mediumLogs = fs.readFileSync(`${logPath}/medium-logs.log`, "utf-8");

		expect(allLogs).toContain(JSON.stringify(mediumLogType));
		expect(mediumLogs).toContain(JSON.stringify(mediumLogType));
	});
	it("should save a log in logs-all.log and high-logs.log", () => {
		const logDatasource = new FileSystemDataSource();

		const highLogType = {
			...logType,
			level: LogSeverityLevel.high,
		};

		logDatasource.saveLog(highLogType);
		const allLogs = fs.readFileSync(`${logPath}/all-logs.log`, "utf-8");
		const highLogs = fs.readFileSync(`${logPath}/high-logs.log`, "utf-8");

		expect(allLogs).toContain(JSON.stringify(highLogType));
		expect(highLogs).toContain(JSON.stringify(highLogType));
	});

	it("should return all logs", async () => {
		const logDatasource = new FileSystemDataSource();
		const lowLog = {
			...logType,
			level: LogSeverityLevel.low,
		};
		const mediumLog = {
			...logType,
			level: LogSeverityLevel.medium,
		};
		const highLog = {
			...logType,
			level: LogSeverityLevel.high,
		};

		// guardamos los logs
		await logDatasource.saveLog(lowLog);
		await logDatasource.saveLog(mediumLog);
		await logDatasource.saveLog(highLog);

		// recuperamos los logs guardados
		const getLowLog = await logDatasource.getLogs(LogSeverityLevel.low);
		const getMediumLog = await logDatasource.getLogs(LogSeverityLevel.medium);
		const getHighLog = await logDatasource.getLogs(LogSeverityLevel.high);

		expect(getLowLog).toEqual(
			expect.arrayContaining([lowLog, mediumLog, highLog]),
		);
		expect(getMediumLog).toEqual(expect.arrayContaining([mediumLog]));
		expect(getHighLog).toEqual(expect.arrayContaining([highLog]));
	});

	it("should not throw an error if path exists", () => {
		new FileSystemDataSource();
		new FileSystemDataSource();

		// esto resuleve el return este -> if (content === "") return [];
	});

	it("should throw an error if severity level is not defined", async () => {
		const myLogDatasourceWithErrorSeverity = new FileSystemDataSource();
		const cusmtomSeveriryLevel = "HARDCORE" as LogSeverityLevel; // lo 'obligas' a que sea del severity para que lo pueda aceptar como si fuera un enum

		try {
			await myLogDatasourceWithErrorSeverity.getLogs(cusmtomSeveriryLevel);
			expect(true).toBe(false);
		} catch (err) {
			const errorString = `${err}`;

			expect(errorString).toContain(
				`${cusmtomSeveriryLevel} not implemented yet`,
			);
		}
	});
});
