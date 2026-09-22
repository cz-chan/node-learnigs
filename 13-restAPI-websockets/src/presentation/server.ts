import express, { Router, type Express } from "express";
import path from "node:path";
import { regex } from "../config/regex.ts";

interface Options {
	port: number;
	// routes: Router;
	publicPath?: string;
}

export class Server {
	private readonly port: number;
	private readonly publicPath: string;
	// private readonly routes: Router;

	constructor(options: Options) {
		this.port = options.port;
		this.publicPath = options.publicPath = "public";
		// this.routes = options.routes;

		// la configuración la hago nada más inicializar la clase, por eso está en el constructor
		this.configure();
	}

	public readonly app: Express = express();
	private serverListener?: any;

	private configure() {
		//* Middlewares
		this.app.use(express.json()); // raw
		this.app.use(express.urlencoded({ extended: true })); // x-www-form-urlencoded

		//* Public Folder
		this.app.use(express.static(this.publicPath));

		//* Routes
		// this.app.use(this.routes); // comento porque inicializo antes el wss y aquí ya no es necesario

		//* SPA /^\/(?!api).*/  <== Únicamente si no empieza con la palabra api
		this.app.get(regex.exclude_api_startWith, (req, res) => {
			// this.app.get("/{*splat}", (req, res) => {
			const indexPath = path.resolve(this.publicPath, "index.html");
			res.sendFile(indexPath);

			return;
		});
	}

	/**
	 * necesito inicializar el wss ANTES de crear el routes para poder escuchar.
	 * para ello necesito hacer este setRoutes aquí y no el 
	 * this.app.use(this.routes)
	 * 
	 * Tenías esto en el app.ts, por lo que siempre el server 
	 * tiene que ser inicializado antes porque el propio wss necesita
	 * del server
	 * 
	 * const server = new Server({
			port: envs.PORT,
			publicPath: envs.PUBLIC_PATH,
			routes: AppRoutes.routes,
		});
	 
		const httpServer = createServer(server.app);
		WssServive.initWss({ server: httpServer }); // el path por defecto es /ws
	 */
	public setRoutes(router: Router) {
		// al hacer esto ya no hace falta como dependencia el routes
		this.app.use(router);
	}

	public async start() {
		// el start SOLO inicializa el servidor
		this.serverListener = this.app.listen(this.port, () => {
			console.log(`Server running on p${this.port}`);
		});
	}

	public close() {
		this.serverListener?.close();
	}
}
