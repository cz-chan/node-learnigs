import { Router } from "express";
import { AuthController } from "./controller.ts";

export class AuthRoutes {
	static get routes(): Router {
		const router = Router();

		const controller = new AuthController();

		router.post("/login", controller.loginUser); // iniciar sesion
		router.post("/register", controller.registerUser); // registrarse

		router.get("/validate-email/:token", controller.validateEmail);

		return router;
	}
}
