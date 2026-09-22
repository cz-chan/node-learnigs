import express, { Router } from "express";
import path from "node:path";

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
	}

	private readonly app = express();
	private serverListener?: any;

	public async start() {
		//* Middlewares
		this.app.use(express.json()); // raw
		this.app.use(express.urlencoded({ extended: true })); // x-www-form-urlencoded

		//* Public Folder
		this.app.use(express.static(this.publicPath));

		//* Routes
		this.app.use(this.routes);

		//* SPA /^\/(?!api).*/  <== Únicamente si no empieza con la palabra api
		this.app.get("/{*splat}", (req, res) => {
			const indexPath = path.resolve(this.publicPath, "index.html");
			res.sendFile(indexPath);

			return;
		});

		this.serverListener = this.app.listen(this.port, () => {
			console.log(`Server running on p${this.port}`);
		});
	}

	public close() {
		this.serverListener?.close();
	}
}
