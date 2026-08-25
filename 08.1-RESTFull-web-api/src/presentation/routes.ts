// rutas

import { Router } from "express";

export class AppRoutes {
	static get routes(): Router {
		const routes = Router();

		routes.get("/api/todos", (req, resp) => {
			return resp.json([
				{ id: 1, text: "Buy milk", createdAt: new Date() },
				{ id: 2, text: "Buy eggs", createdAt: null },
				{ id: 3, text: "Buy plants", createdAt: new Date() },
			]);
		});

		return routes;
	}
}
