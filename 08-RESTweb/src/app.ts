import { Server } from "./presentation/server.ts";

(async () => {
	main();
})();

function main() {
	const server = new Server();

	server.start();
}
