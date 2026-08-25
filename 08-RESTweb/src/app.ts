import http from "http"; // protocolo antiguo por defecto
import fs from "node:fs";

const server = http.createServer((req, resp) => {
	console.log(req.url);

	// resp.write("hola men");
	// resp.end();

	// resp.writeHead(200, { "Content-Type": "text/html" });
	// resp.write("<h1>Hola men</h1>");
	// resp.end();

	// const data = {
	// 	name: "chema",
	// 	age: 29,
	// 	city: "Murcia",
	// };
	// resp.writeHead(200, { "Content-Type": "application/json" });
	// resp.end(JSON.stringify(data));

	if (req.url === "/") {
		const htmlFile = fs.readFileSync("./public/index.html", "utf-8"); // leo el archivo
		resp.writeHead(200, { "Content-Type": "text/html" }); // le dihgo que tipo de archivo es y el status

		resp.end(htmlFile); // envio el archivo como respuesta

		return;
	}

	if (req.url?.endsWith(".js")) {
		resp.writeHead(200, { "Content-Type": "application/javascript" }); // larchivo tipo js
	} else if (req.url?.endsWith(".css")) {
		resp.writeHead(200, { "Content-Type": "text/css" });
	}

	try {
		const content = fs.readFileSync(`./public${req.url}`, "utf-8"); // leo el archivo
		resp.end(content);
	} catch {
		resp.writeHead(404, { "Content-Type": "text/plain" });
		resp.end("404 Not Found");
	}

	// else {
	// 	resp.writeHead(400, { "Content-Type": "text/html" });
	// 	resp.writeHead(400, { "Content-Type": "text/css" }); // error en css
	// 	resp.writeHead(400, { "Content-Type": "application/javascript" }); // error en js
	// 	resp.end();
	// }
});

server.listen(8080, () => {
	console.log("Server running in port 8080");
});
