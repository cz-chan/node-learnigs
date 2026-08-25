import experss from "express";

export class Server {
	// esto puede llegar a ser una dependencia oculta y debería estar en el start
	private app = experss();

	async start() {
		// para servir lo que hay en la carpeta pulic tenemos que hacer/configurar un 'middleware'
		this.app.use(experss.static("public"));

		this.app.listen(3000, () => {
			console.log("Server running in port 3000");
		});
	}
}
