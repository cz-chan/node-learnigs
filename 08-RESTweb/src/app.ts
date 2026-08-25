import http2 from "http2"; // nuevo protocolo: https://hpbn.co/http2/
import fs from "node:fs";

/* 
en https no puede ser un createServer sino un createSecureserver y 
este te pide un objeto que reciba el key y el certificado SSL de seguridad 
para saber que es una petición segura

estos se pueden generar a través de: https://gist.github.com/Klerith/bc65ca4f398cadd7f292c26a04d62012

con esto, copias enla terminal y siguiendo los pasos, te crea unos archivos que van a estar en el root
y que mueves a una carpeta key (por tenerlo más ordenado) y le pasas los elementos al objeto como ruta


pero aunque las crees, estas variables el navegador te van a decir que no son válidas porque son
autofirmadas (self-signed), no las emite una CA de confianza.
El navegador solo confía en certs firmados por CAs en su store raíz. Para localhost/dev es normal 
ver "no válido/no seguro"

	{
		key: fs.readFileSync('./keys/server.key'),
		cert: fs.readFileSync('./keys/server.crt'),
	}

*/
const server = http2.createSecureServer(
	{
		key: "",
		cert: "",
	},
	(req, resp) => {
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
	},
);

server.listen(8080, () => {
	console.log("Server running in port 8080");
});
