import { ServerApp } from "./presentation/server.js";

(async () => {
	main();
})();

function main() {
	ServerApp.start();
}
