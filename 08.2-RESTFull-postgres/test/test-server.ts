import { envs } from "../src/config/envs.ts";
import { AppRoutes } from "../src/presentation/routes.ts";
import { Server } from "../src/presentation/server.ts";

/**
 * esto necesito crearlo porque para hacer el testing del routes con express, necesito
 * pasarle a la request de supertest (import request from "supertest";) la propia app
 * (private app = experss();) pero al ser una clase privada, necesito crear una
 * instancia de esta con las variables del testing.
 *
 * Por eso este archivo no es un .test.ts
 *
 */

export const testServer = new Server({
	port: envs.PORT,
	public_path: envs.PUBLIC_PATH,
	routes: AppRoutes.routes,
});
