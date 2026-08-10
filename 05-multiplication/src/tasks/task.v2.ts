import fs from "node:fs";
import path from "node:path";

/**
 * Sube directorio a directorio desde `from` hasta encontrar el primer package.json.
 * Esa carpeta es la raíz del proyecto (aquí: 05-multiplication/).
 *
 * Así el output NO depende ni del cwd (desde dónde lanzas el comando) ni de la
 * profundidad a la que viva este archivo: si mañana muevo task.v2.ts a otra
 * subcarpeta, sigue escribiendo en el mismo sitio.
 *
 * El `if (parent === dir)` es la condición de parada: path.dirname("/") devuelve
 * "/", así que cuando deja de cambiar significa que llegué a la raíz del disco
 * sin encontrar nada -> corto en vez de hacer un bucle infinito.
 */
function findProjectRoot(from: string): string {
	let dir = from;

	while (!fs.existsSync(path.join(dir, "package.json"))) {
		const parent = path.dirname(dir);
		if (parent === dir) throw new Error("No encuentro package.json");
		dir = parent;
	}

	return dir;
}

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

const base: number = 5;
const multiply = multiplicationTable(base);

/*
import.meta.dirname = carpeta de ESTE archivo (Node 20.11+, solo en ESM).
Es el punto de partida del bucle; a partir de ahí findProjectRoot ya sube solo.
*/
const projectRoot: string = findProjectRoot(import.meta.dirname);

// path.join une segmentos con el separador del SO (/ en mac-linux, \ en windows)
const outputDir: string = path.join(projectRoot, "task-files");

// OJO: writeFileSync NO crea directorios, tienen que existir antes.
// { recursive: true } crea toda la cadena de carpetas y no falla si ya existe.
fs.mkdirSync(outputDir, { recursive: true });

const pathURL: string = path.join(outputDir, `multiply_file-base-${base}.txt`);
fs.writeFileSync(pathURL, multiply, "utf8");

console.log(`✅ Creado: ${pathURL}`);
