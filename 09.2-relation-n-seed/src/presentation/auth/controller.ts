import type { Request, Response } from "express"; // deben ser de express
import { RegisterUserDTO } from "../../domain/dtos/auth/register-user.dto.ts";
import type { AuthService } from "../services/auth.service.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { LoginUserDTO } from "../../domain/dtos/auth/login-user.dto.ts";

export class AuthController {
	public readonly authService: AuthService;

	// DI
	constructor(authService: AuthService) {
		this.authService = authService;
	}
	// para el manejo de errores dentro de la clase
	private handleError = (error: unknown, resp: Response) => {
		if (error instanceof CustomError)
			return resp.status(error.statusCode).json({ error: error.message });

		console.log(`${error}`); // esto tendría que ir a winston o a un logger
		return resp.status(500).json({ error: "Internal server error" });
	};

	// métodos que te permiten hacer las tareas respectivas en las distintas rutas que tienes en el routess
	registerUser = async (req: Request, resp: Response) => {
		const [error, registerDTO] = RegisterUserDTO.create(req.body);

		// aquí no puedo enviar un customError porque crea un error y la respuesta nunca se envía.
		// Tienes que o responder, o lanzar y capturar
		if (!registerDTO) return resp.status(400).json({ error });

		// esto está mal porque Service = crea y lanza CustomError (conoce el motivo del fallo:
		// email duplicado → 400) y el controller captura y traduce a HTTP. No crea CustomError
		// salvo el 500 genérico para lo desconocido.
		// try {
		// 	const user = await this.authService.registerUser(registerDTO);
		// 	resp.json(user);
		// } catch (error) {
		// 	throw CustomError.internalServer(`${error}`);
		// }
		// sería así ⬇️
		try {
			const user = await this.authService.registerUser(registerDTO);
			resp.json(user);
		} catch (error) {
			this.handleError(error, resp);
		}
	};

	loginUser = async (req: Request, resp: Response) => {
		const [error, loginUserDTO] = LoginUserDTO.create(req.body);

		if (!loginUserDTO) return resp.status(400).json({ error });

		try {
			const user = await this.authService.loginUser(loginUserDTO);
			resp.json(user);
		} catch (error) {
			this.handleError(error, resp);
		}
	};

	validateEmail = async (req: Request, resp: Response) => {
		const token = req.params.token;

		if (typeof token !== "string")
			// esto solo es para TS ya que express coge el error en 404 ya
			throw CustomError.badRequest("Token is not valid or is forbidden!");

		try {
			await this.authService.validateEmail(token);
			resp.json("Email validated!");
		} catch (error) {
			this.handleError(error, resp);
		}
	};
}
