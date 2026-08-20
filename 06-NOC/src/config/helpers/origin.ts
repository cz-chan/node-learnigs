import path from "node:path";

/**
 * constrante que me devuelve el nombre del fichero que se le está pasando
 * SIN la extensión para que no haya una desincronización entre la carpeta
 * dist (.js) y los demás ficheros en desarrollo (.ts)
 *
 * El originFilename que recibe tiene que ser un `import.meta.filename` para
 * poder coger dicho path
 */

export const getOriginFileName = (originFilename: string) =>
	path
		.basename(originFilename, path.extname(originFilename))
		.replace(/\.test$/, ""); // para que los test pasen
