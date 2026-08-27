/*
 * Punto único de salida de todos los errores de la app.
 * Traduce dominio -> HTTP: el dominio decide QUÉ pasó (CustomError), esto decide
 * con qué status se cuenta. Por eso vive en presentation y no en domain.
 */

import type { NextFunction, Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";

/*
 * OJO: los 4 parámetros son OBLIGATORIOS aunque no use req ni next.
 * Express decide si un middleware es de errores mirando fn.length === 4.
 * Si quito "next" porque no lo uso, pasa a ser un middleware normal y no
 * le llega ningún error nunca.
 */
export const errorHandler = (
	err: unknown,
	_req: Request,
	resp: Response,
	_next: NextFunction,
) => {
	// unknown y no Error: en JS se puede lanzar cualquier cosa, así que me obligo a estrechar
	if (err instanceof CustomError)
		return resp.status(err.statusCode).json({ error: err.message });

	/*
	 * Lo que llegue aquí es un error que no previmos (Prisma, un bug, etc.).
	 * Va al log, NO al cliente: no quiero filtrar detalles de la BD.
	 */
	console.error(err);

	return resp.status(500).json({ error: "Internal server error" });
};
