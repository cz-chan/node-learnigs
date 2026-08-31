import { Router } from "express";
import { AuthController } from "./controller.ts";
import { AuthService } from "../services/auth.service.ts";
import { envs } from "../../config/envs.ts";
import { JWTGenerator } from "../../config/jwt/jwt.adapter.ts";
import { EmailService } from "../services/email.service.ts";

export class AuthRoutes {
	static get routes(): Router {
		const router = Router();

		// creo el token del seed
		const jwt = new JWTGenerator(envs.JWT_SEED);

		// creo el email service (ojo con el orden que debe tener el mismo que la firma)
		const emailService = new EmailService(
			envs.MAILER_SERVICE,
			envs.MARILER_EMAIL,
			envs.MAILER_SECRET_KEY,
		);

		const authService = new AuthService(jwt, emailService);

		const controller = new AuthController(authService);

		router.post("/login", controller.loginUser); // iniciar sesion
		router.post("/register", controller.registerUser); // registrarse

		router.get("/validate-email/:token", controller.validateEmail);

		return router;
	}
}
