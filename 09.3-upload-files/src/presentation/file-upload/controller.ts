import type { Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";

export class UploadFilesController {
	constructor() {}

	private handleError = (error: unknown, resp: Response) => {
		if (error instanceof CustomError)
			return resp.status(error.statusCode).json({ error: error.message });

		console.log(`${error}`); // esto tendría que ir a winston o a un logger
		return resp.status(500).json({ error: "Internal server error" });
	};

	public async getFiles(req: Request, resp: Response) {
		return resp.json("Get Files");
	}
	public async uploadFile(req: Request, resp: Response) {
		return resp.json("Upload File");
	}
	public async uploadFiles(req: Request, resp: Response) {
		return resp.json("Upload Multiple Files");
	}
}
