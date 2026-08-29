import type { Request, Response } from "express"; // deben ser de express

export class AuthController {
	// DI
	constructor() {}

	// métodos que te permiten hacer las tareas respectivas en las distintas rutas que tienes en el routess
	registerUser = (req: Request, resp: Response) => {
		resp.json("registerUser");
	};

	loginUser = (req: Request, resp: Response) => {
		resp.json("loginUser");
	};

	validateEmail = (req: Request, resp: Response) => {
		resp.json("validateEmail");
	};
}
