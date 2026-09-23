import { createServer } from "node:http";
import { envs } from "./config/envs.ts";
import { AppRoutes } from "./presentation/routes.ts";
import { Server } from "./presentation/server.ts";
import { WssService } from "./presentation/services/wss.service.ts";

(async () => {
	main();
})();

function main() {
	const server = new Server({
		port: envs.PORT,
		publicPath: envs.PUBLIC_PATH,
		// routes: AppRoutes.routes,
	});

	const httpServer = createServer(server.app);
	WssService.initWss({ server: httpServer }); // el path por defecto es /ws

	// creas el server después de inicializar el servidor wss
	server.setRoutes(AppRoutes.routes);

	// server.start(); // este es el server de express y no quiero levantar ese, el que quieres es el de ws
	httpServer.listen(envs.PORT, () => {
		console.log(`server running in port: ${envs.PORT}`);
	});
}
