import { WebSocketServer } from "ws";

// wss: es el server -> web socket server
// ws: es el cliente -> web socket
// cada instancia de un navegador es un nuevo cliente ws

const wss = new WebSocketServer({ port: 3000 });

wss.on("connection", function connection(ws) {
	console.log("client connected...");

	ws.on("error", console.error);

	ws.on("message", function message(data) {
		// aquí es donde se escucha el mensaje del cliente
		// console.log("Desde el cliente:", data); // sale tipo Buffer

		// hay que pasarlo como string y después convertirlo
		const payload = JSON.stringify({
			message: "custom-message",
			payload: data.toString(),
		});

		// enviar la data del server al client
		ws.send(data.toString().toUpperCase());

		// no puedes hacerlo porque solo acepta tipo string por lo que tienes que transformarlo
		// ws.send(payload);
		// ws.send(JSON.stringify(payload));

		// https://www.npmjs.com/package/ws#server-broadcast

		//* a todos los clientes incluido uno mismo
		// wss.clients.forEach(function each(client) {
		// 	// esto lo que hace es enviar el mensaje del cliente a cada cliente que esté .OPEN
		// 	if (client.readyState === WebSocket.OPEN) {
		// 		client.send(payload, { binary: false });
		// 	}
		// });

		//* a todos excepto al emisor
		wss.clients.forEach(function each(client) {
			// esto lo que hace es enviar el mensaje del cliente a cada cliente que esté .OPEN
			if (client !== ws && client.readyState === WebSocket.OPEN) {
				client.send(payload, { binary: false });
			}
		});
	});

	// ws.send("hola desde el server");
});

console.log("server running on port 3000");
