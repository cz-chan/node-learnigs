import { Router } from "express";
import { AuthController } from "./controller.ts";
import { AuthService } from "../services/auth.service.ts";

export class AuthRoutes {
	static get routes(): Router {
		const router = Router();
		const authService = new AuthService();

		const controller = new AuthController(authService);

		router.post("/login", controller.loginUser); // iniciar sesion
		router.post("/register", controller.registerUser); // registrarse

		router.get("/validate-email/:token", controller.validateEmail);

		return router;
	}
}
