import fs from "node:fs";

function multiplicationTable(table: number): string {
	let buildTable: string = ``;

	for (let i = 0; i <= 10; i++) {
		buildTable += `${i} X ${table} = ${i * table}\n`;
	}

	return `
===============================
      TABLA DEL ${table}
=============================== \n
${buildTable}\n
`;
}

// console.log(multiplicationTable(5));

const base: number = 5;
const multiply = multiplicationTable(base);

/* 
es relativo al cwd, no al archivo. Si lanzas desde la raíz del proyecto busca
05-multiplication/task-files/, que no existe.
*/
// fs.writeFileSync("./task-files/multiply_file.txt", multiply, "utf8");

/* 
OJO writeFileSync NO crea el directorio, ya tiene que existir para que el FILE pueda crearse
o se usa primero el mkdirSync para crearlo antes y después escribir el file

en mkdirSync se usa el { recursive: true } por si existen rutas anidadas que tb las cree
*/
// const outputDir: string = "task-files/folder1/folder2";
const outputDir: string = "task-files";
fs.mkdirSync(outputDir, { recursive: true });

const pathURL = `${outputDir}/multiply_file-base-${base}.txt`;
fs.writeFileSync(pathURL, multiply, "utf8");

/**
 * EL PROBLEMA DE HACERLO DE ESTA MANERA ES QUE ESTAMOS "ANCLANDO" EL DIRECTORIO Y FILES QUE SE CREAN
 * AL ARCHIVO QUE ESTÁ EJECUTANDO EL SCRIPT, EN ESTE CASO EL task.ts.
 *
 * COMO task.ts ESTÁ DENTRO DEL TASKS, EL outputDir SE CREA DENTRO DE ESTE DIR DE tasks/ QUE ES DONDE
 * ESTÁ ESTE ARCHIVO task.ts.
 *
 * PARA SOLUCIONARLO Y HACERLO RELATIVO AL PATH DEL PROYECTO, POR EJEMPLO, SI QUIERO QUE SEA EN EL ROOT
 * DE LA CARPETA 05-multiplication, NECESITO USAR EL MÓDULO DE NODE "path" -> import path from "node:path"
 * Y COMO EN EL ROOT DEL DIRECTORIO ES DONDE SE ENCUNTRA EL package.json, LO QUE HACE ES CREAR UN BUCLE
 * QUE ESTÉ DONDE ESTÉ, VAYA SUBIENDO ARCHIVOS HASTA QUE SE ENCUENTRE EL PRIMER package.json POR LO QUE
 * ESTARÍA EN EL PRIMER ROOT
 */
