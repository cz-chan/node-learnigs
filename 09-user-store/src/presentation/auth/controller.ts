import type { Request, Response } from "express"; // deben ser de express
import { RegisterUserDTO } from "../../domain/dtos/auth/register-user.dto.ts";

export class AuthController {
	// DI
	constructor() {}

	// métodos que te permiten hacer las tareas respectivas en las distintas rutas que tienes en el routess
	registerUser = (req: Request, resp: Response) => {
		const [error, registerDTO] = RegisterUserDTO.create(req.body);

		// aquí no puedo enviar un customError porque crea un error y la respuesta nunca se envía.
		// Tienes que o responder, o lanzar y capturar
		if (!registerDTO) return resp.status(400).json({ error });

		resp.json(registerDTO);
	};

	loginUser = (req: Request, resp: Response) => {
		resp.json("loginUser");
	};

	validateEmail = (req: Request, resp: Response) => {
		resp.json("validateEmail");
	};
}
