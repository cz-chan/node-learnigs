import type { Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";

export function handleError(error: unknown, resp: Response): Response {
	if (error instanceof CustomError) {
		return resp.status(error.statusCode).json({ error: error.message });
	}
	console.log(`${error}`); // esto tendría que ir a winston o a un logger
	return resp.status(500).json({ error: "Internal server error" });
}
