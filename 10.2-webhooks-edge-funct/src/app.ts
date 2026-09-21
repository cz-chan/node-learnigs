import express from "express";
import { envs } from "./config/envs.ts";
import { GithubController } from "./presentation/github/controller.ts";
import { GithubService } from "./presentation/services/github.service.ts";
import { DiscordService } from "./presentation/services/discord.service.ts";
import { GithubSha256Middleware } from "./presentation/middleware/github-sha256.middleware.ts";

(() => {
	main();
})();

function main() {
	const githubMiddleware = [
		new GithubSha256Middleware(envs.SECRET_AUTH_TOKEN).verifyGithubSignature,
	];

	const app = express();

	// este express.json es para coger la data que viene en forma de 'application/json' que le has
	// dicho como lo querías en github (para x-www-form...) sería otra forma:
	// -> app.use(express.urlencoded({ extended: true }))
	app.use(express.json());

	const githubService = new GithubService();
	const discordService = new DiscordService(envs.DISCORD_WEBHOOK);

	const controller = new GithubController(githubService, discordService);

	app.post("/api/github", githubMiddleware, controller.webhookHandler);

	app.listen(envs.PORT, () => {
		console.log("running in p3000");
	});
}
