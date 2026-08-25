import experss, { Router } from "express";
import path from "node:path";

export interface Options {
	routes: Router; // necesito un router de express para servir las rutas en el server
	port: number;
	public_path: string;
}

export class Server {
	// esto puede llegar a ser una dependencia oculta y debería estar en el start
	private app = experss();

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

	async start() {
		// middleware (parseo de la info que viene en el body y la pasa a json)
		this.app.use(experss.json()); // cualquier petición (pasa por aquí) y si tiene body, lo serializa en json -> en formato raw
		this.app.use(experss.urlencoded({ extended: true })); // permite que el formato x-www-form-urlencoded pueda ser enviado en los headers y lo parsee

		// para servir lo que hay en la carpeta pulic tenemos que hacer/configurar un 'middleware'
		this.app.use(experss.static(this.publicPath));

		//ROUTES -> pasan a ser parte del routes.ts
		// hay que registrarlas ANTES del comodín, si no el '/{*splat}' se las come
		this.app.use(this.routes);

		// this.app.get("/api/todos", (req, resp) => {
		// 	return resp.json([
		// 		{ id: 1, text: "Buy milk", createdAt: new Date() },
		// 		{ id: 2, text: "Buy eggs", createdAt: null },
		// 		{ id: 3, text: "Buy plants", createdAt: new Date() },
		// 	]);
		// });

		/*
		ESTO ES ÚTIL PARA SPA (single page application)

		en Express 5 el wildcard debe tener nombre: '*splat' y no únicamente con '*'
		las llaves lo hacen opcional, así también entra la raíz '/'

		this.app.get(/ .* /, (req, resp) =>

		*/
		this.app.get("/{*splat}", (req, resp) => {
			// en ESM no existe la variable __dirnme a través del path.join()__dirname + ...)
			// y se tiene que hacer a través del import.meta.dirname
			const indexPath = path.resolve(this.publicPath, "index.html");

			resp.sendFile(indexPath);

			return;
		});

		this.app.listen(this.port, () => {
			console.log(`Server running in port ${this.port}`);
		});
	}
}
