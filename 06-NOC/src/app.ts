import { envs } from "./config/envs.ts";
import { ServerApp } from "./presentation/server.ts";

(async () => {
	main();
})();

function main() {
	ServerApp.start();
	// console.log(envs.PORT);
	// console.log(envs.MAILER_EMAIL);
	// console.log(envs);
}
