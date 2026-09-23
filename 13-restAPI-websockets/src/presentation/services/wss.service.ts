// https://www.npmjs.com/package/ws#external-https-server
// singleton -> porque solo quieres una única instancia del server.
//  no quieres que se creeb más de una instancia y por ende, tengas más de un servidor corriendo

import type { Server } from "node:http";
import WebSocket, { WebSocketServer } from "ws";

interface Options {
	server: Server;
	path?: string; // ws://...
}

export class WssService {
	// este wss es lo que tiene los clientes y formas de mandar mensajes
	private wss: WebSocketServer;

	// es privado porque no quieres que se inicialice fuera de esta clase
	private constructor(options: Options) {
		const { server, path = "/ws" } = options; // localhost:300/ws
		this.wss = new WebSocketServer({ server, path });

		this.start();
	}

	// esta propiedad la necesitas para mantener la "instancia" inicializada

	private static _instance: WssService;

	// con esto obtinees la intancia de tu servidor. si está o no "on air"
	static get instance(): WssService {
		if (!WssService._instance) {
			throw "WssService is not initialized";
		}

		return WssService._instance;
	}

	// inicializar el servidor donde l pasas las options uqe es lo que tiene el path
	// y el server con los users y las formas de comunicarre con ellos
	static initWss(options: Options) {
		WssService._instance = new WssService(options);
	}

	// método para enviar el mensaje entre servidor y cliente con ws cuando esté abierto
	public sendMessage(type: string, payload: Object) {
		this.wss.clients.forEach((client) => {
			if (client.readyState === WebSocket.OPEN) {
				// si el cliente está open, cualquiera, le envío el mensaje que quiero enviarle
				client.send(JSON.stringify({ type, payload }));
				// el payload es lo que lleva el número de tickets
			}
		});
	}

	// para inicializar el server
	public start() {
		this.wss.on("connection", (ws: WebSocket) => {
			console.log("client connected");

			ws.on("close", () => console.log("client disconnected"));
		});
	}
}
