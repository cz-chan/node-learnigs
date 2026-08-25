import experss from "express";
import path from "node:path";

export interface Options {
	port: number;
	public_path: string;
}

export class Server {
	// esto puede llegar a ser una dependencia oculta y debería estar en el start
	private app = experss();

	// lugar donde recibo las variables: constructor
	private readonly port: number;
	private readonly publicPath: string;

	constructor(options: Options) {
		const { port, public_path } = options;

		this.port = port;
		this.publicPath = public_path;
	}

	async start() {
		// para servir lo que hay en la carpeta pulic tenemos que hacer/configurar un 'middleware'
		this.app.use(experss.static(this.publicPath));

		/*
		gracias a express si la ruta no existe, puedes enviar una custom response y no un error.
		el * es para decirle que todas las rutas que no sean public (porque así lo he nombrado yo)
		o que no estén ahí, caigan en ese *
		en Express 5 el wildcard debe tener nombre: '*splat'.
		las llaves lo hacen opcional, así también entra la raíz '/'
		this.app.get(/ .* /, (req, resp) => { // con la sintaxis regex tb funcionaría
			console.log(req.url);
			resp.send("Hola desde la ruta mala");
		});
		*/
		this.app.get("/{*splat}", (req, resp) => {
			// cuando haya un error en la página y no exista y vaya al home, necesitas retornar el path
			// al que quieres que apunte de forma absoluta
			// en ESM no existe la variable __dirnme a través del path.join()__dirname + ...)
			// y se tiene que hacer a través del import.meta.dirname
			const indexPath = path.resolve(this.publicPath, "index.html");

			// console.log(req.url, req.params.splat);
			// resp.send("Hola desde la ruta inexistente");
			resp.sendFile(indexPath);

			return;
		});

		this.app.listen(this.port, () => {
			console.log(`Server running in port ${this.port}`);
		});
	}
}
