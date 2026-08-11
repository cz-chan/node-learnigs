import fs from "node:fs";
import { yarg } from "./config/plugins/yargs.plugin.ts";

// como devuelve una promise, debe tener el await ya sea aquí o en el yarg.plugin.ts
const { b: baseTable, l: limitTable, s: showTable } = yarg;

function multiplicationTable(
	tableBase: number,
	tableLimit: number,
	tableDisplay?: boolean,
): string {
	let buildTable: string = ``;

	for (let i = 0; i <= tableLimit; i++) {
		buildTable += `${i} X ${tableBase} = ${i * tableBase}\n`;
	}

	if (tableDisplay)
		console.log(`
===============================
    TABLA DEL ${tableBase}
=============================== \n
${buildTable}\n
    `);

	return `
===============================
      TABLA DEL ${tableBase}
=============================== \n
${buildTable}\n
`;
}

// const base: number = 5;
const multiply = multiplicationTable(baseTable, limitTable, showTable);

const outputDir: string = "table-files";
fs.mkdirSync(outputDir, { recursive: true });

const pathURL = `${outputDir}/multiply-base-${baseTable}-limit-${limitTable}.txt`;
fs.writeFileSync(pathURL, multiply, "utf8");

/**
 * la aquitectura limpia en este caso de uso es complicada el testeo pq está todo muy acoplado
 * entre sí y no hay funciones que se exporten
 */
