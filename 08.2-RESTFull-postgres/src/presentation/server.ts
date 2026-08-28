import compression from "compression";
import express, { type Express, Router } from "express";
import path from "node:path";
import { errorHandler } from "./middlewares/error.middleware.ts";

export interface Options {
	routes: Router; // necesito un router de express para servir las rutas en el server
	port: number;
	public_path: string;
}

export class Server {
	// esto puede llegar a ser una dependencia oculta y debería estar en el start
	// private app = express();

	/*
	 * para hacer el test, necesito pasar del app privada a una pública para poder acceder a
	 * ella pero la hago readonly para que nunca pueda ser cambiada.
	 *
	 * El `: Express` es obligatorio: al ser pública, TS tiene que declarar su tipo, y el
	 * inferido vive en @types/express-serve-static-core (dependencia transitiva, dentro de
	 * .pnpm/) que no es referenciable desde aquí -> error TS2883.
	 */
	public readonly app: Express = express();

	private listener?: ReturnType<Express["listen"]>;

	// lugar donde recibo las variables: constructor
	private readonly port: number;
	private readonly publicPath: string;
	private readonly routes: Router;

	constructor(options: Options) {
		const { port, public_path, routes } = options;

		this.port = port;
		this.publicPath = public_path;
		this.routes = routes;
	}

	/*
	 * Registrar los middlewares/rutas está separado del listen() para que los tests puedan
	 * montar la app (supertest levanta su propio servidor efímero) sin ocupar un puerto real.
	 */
	setRoutes() {
		// middleware (parseo de la info que viene en el body y la pasa a json)
		this.app.use(express.json()); // cualquier petición (pasa por aquí) y si tiene body, lo serializa en json -> en formato raw
		this.app.use(express.urlencoded({ extended: true })); // permite que el formato x-www-form-urlencoded pueda ser enviado en los headers y lo parsee

		this.app.use(express.static(this.publicPath));

		this.app.use(this.routes);

		// middleware que express recomienda instalar para hacer compresiones
		this.app.use(compression());

		this.app.get("/{*splat}", (req, resp) => {
			const indexPath = path.resolve(this.publicPath, "index.html");

			resp.sendFile(indexPath);

			return;
		});

		/*
		 * SIEMPRE el último use(): Express recorre la pila en orden de registro,
		 * así que solo captura lo que se lanza ANTES de él.
		 */
		this.app.use(errorHandler);
	}

	async start() {
		this.setRoutes();

		this.listener = this.app.listen(this.port, () => {
			console.log(`Server running in port ${this.port}`);
		});
	}

	// sin esto jest se queda colgado: el socket del listen() mantiene vivo el event loop
	close() {
		this.listener?.close();
	}
}
