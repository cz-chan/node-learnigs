import express, { Router } from "express";
import path from "node:path";
import { FileUploadAdapter } from "../config/file-upload/file-upload.adapter.ts";

interface Options {
	port: number;
	routes: Router;
	public_path: string;
}

export class Server {
	private app = express();

	private serverListener?: any;

	private readonly port: number;
	private readonly publicPath: string;
	private readonly routes: Router;

	constructor(options: Options) {
		const { port, routes, public_path = "public" } = options;
		this.port = port;
		this.publicPath = public_path;
		this.routes = routes;
	}

	async start() {
		//* Middlewares
		this.app.use(express.json()); // raw
		this.app.use(express.urlencoded({ extended: true })); // x-www-form-urlencoded
		this.app.use(FileUploadAdapter.middleware()); // middleware de express-fileupload

		//* Public Folder
		this.app.use(express.static(this.publicPath));

		//* Routes
		this.app.use(this.routes);

		this.app.get("/{*splat}", (req, res) => {
			const indexPath = path.resolve(this.publicPath, "index.html");
			res.sendFile(indexPath);

			return;
		});

		this.serverListener = this.app.listen(this.port, () => {
			console.log(`Server running on port ${this.port}`);
		});
	}

	public close() {
		this.serverListener?.close();
	}
}
