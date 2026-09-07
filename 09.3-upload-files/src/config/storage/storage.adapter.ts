/**
 * este archivo es útil para eliminar las dependencias de fs:node y path:node
 * del archivo file-upload.service.ts y así no tener que depender de esos
 * mkdir y exists y tener problemas a la hora de migrar a una db distinta donde
 * alojar y crear estas carpetas (ejemplo S3)
 */

// es promises porque la interface así lo he hecho porlo que no hace falta poner ningún await.
// ya estoy trayendo yo en concreto la promesa de /promises
import fs from "node:fs/promises";
import path from "node:path";

import type { Storage } from "./storage.interface.ts";

export const GO_TO_ROOT = "../../../";

export class FsStorageAdapter implements Storage {
	// esto guarda el path que existe. es un Set porque no permite duplicados
	private readonly ensuredLocations = new Set<string>();

	// hago una única vez el root
	private readonly root = path.resolve(import.meta.dirname, GO_TO_ROOT);

	// método que crea el location
	resolveLocation(...segments: string[]): string {
		/*
    Convierte segmentos sueltos en una ruta absoluta colgada de la raíz 
    del proyecto, sin que el llamante sepa dónde está esa raíz.

    ejemplo:
      - resolveLocation("uploads", "users") 
        ->  /Users/.../09.3-upload-files/uploads/users
      - resolveLocation("uploads", "users", "a1b2.jpg") 
        -> /Users/.../09.3-upload-files/uploads/users/a1b2.jpg
		*/
		return path.resolve(this.root, ...segments);
	}

	// método que asegura que existe la location
	async ensureLocation(location: string): Promise<void> {
		// si ya existe, return
		if (this.ensuredLocations.has(location)) return;

		// validación si no existe -> no teine sentido porqeu ya he preguntado
		// si .has(location)
		// if (!this.ensuredLocations.has(location)) {
		// }
		await fs.mkdir(location, { recursive: true }); // espero que cree el directorio
		this.ensuredLocations.add(location); // añado el location al set para decirle que ya está hecho
	}

	// comprueba si el recurso existe. NO se cachea en ensuredLocations:
	// un fichero se puede borrar, una carpeta creada no desaparece sola
	async exists(fileName: string): Promise<boolean> {
		try {
			await fs.stat(fileName); // resuelve si existe, lanza (ENOENT) si no
			return true;
		} catch {
			// se traga también EACCES (permisos), pero para servir imágenes
			// da igual: en ambos casos la respuesta es 404
			return false;
		}
	}

	// este adapter no puede ser static porque necesita guardar un estado (path)
	// static async(folderPath: string): Storage {
	// 	if (!fs.existsSync(folderPath)) {
	// 		fs.mkdirSync(folderPath, { recursive: true });
	// 	}
	// }
}
