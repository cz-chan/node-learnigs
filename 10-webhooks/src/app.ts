import express from "express";
import { envs } from "./config/envs.ts";
import { GithubController } from "./presentation/github/controller.ts";
import { GithubService } from "./presentation/services/github.service.ts";

(() => {
	main();
})();

function main() {
	const app = express();

	// este express.json es para coger la data que viene en forma de 'application/json' que le has
	// dicho como lo querías en github (para x-www-form...) sería otra forma:
	// -> app.use(express.urlencoded({ extended: true }))
	app.use(express.json());

	const githubService = new GithubService();

	const controller = new GithubController(githubService);
	app.post("/api/github", controller.webhookHandler);

	app.listen(envs.PORT, () => {
		console.log("running in p3000");
	});
}
