import express, { Router, type Express } from "express";
import path from "node:path";
import { regex } from "../config/regex.ts";

interface Options {
	port: number;
	routes: Router;
	publicPath?: string;
}

export class Server {
	private readonly port: number;
	private readonly publicPath: string;
	private readonly routes: Router;

	constructor(options: Options) {
		this.port = options.port;
		this.publicPath = options.publicPath = "public";
		this.routes = options.routes;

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
		this.app.use(this.routes);

		//* SPA /^\/(?!api).*/  <== Únicamente si no empieza con la palabra api
		this.app.get(regex.exclude_api_startWith, (req, res) => {
			// this.app.get("/{*splat}", (req, res) => {
			const indexPath = path.resolve(this.publicPath, "index.html");
			res.sendFile(indexPath);

			return;
		});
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
