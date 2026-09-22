// https://www.npmjs.com/package/ws#external-https-server
// singleton -> porque solo quieres una única instancia del server.
//  no quieres que se creeb más de una instancia y por ende, tengas más de un servidor corriendo

import type { Server } from "node:http";
import WebSocket, { WebSocketServer } from "ws";

interface Options {
	server: Server;
	path?: string; // ws://...
}

export class WssServive {
	// este wss es lo que tiene los clientes y formas de mandar mensajes
	private wss: WebSocketServer;

	// es privado porque no quieres que se inicialice fuera de esta clase
	private constructor(options: Options) {
		const { server, path = "/ws" } = options; // localhost:300/ws
		this.wss = new WebSocketServer({ server, path });

		this.start();
	}

	// esta propiedad la necesitas para mantener la "instancia" inicializada

	private static _intance: WssServive;

	// con esto obtinees la intancia de tu servidor. si está o no "on air"
	static get intance(): WssServive {
		if (!WssServive._intance) {
			throw "WssService is not initialized";
		}

		return WssServive._intance;
	}

	// inicializar el servidor donde l pasas las options uqe es lo que tiene el path
	// y el server con los users y las formas de comunicarre con ellos
	static initWss(options: Options) {
		WssServive._intance = new WssServive(options);
	}

	// para inicializar el server
	public start() {
		this.wss.on("connection", (ws: WebSocket) => {
			console.log("client connected");

			ws.on("close", () => console.log("client disconnected"));
		});
	}
}
