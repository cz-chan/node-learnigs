import type { Request, Response } from "express";
import type { GithubService } from "../services/github.service.ts";
import { GithubStarDTO } from "../../domain/dtos/github/github-star.dto.ts";
import { GithubIssueDTO } from "../../domain/dtos/github/github-issue.dto.ts";
import type { DiscordService } from "../services/discord.service.ts";

export class GithubController {
	private readonly githubService: GithubService;
	private readonly discordService: DiscordService;

	constructor(githubService: GithubService, discordService: DiscordService) {
		this.githubService = githubService;
		this.discordService = discordService;
	}

	public webhookHandler = async (req: Request, resp: Response) => {
		// la maypría de gente mandan el body en la req como un string por lo que tendrás que hacer
		// JSON.parse(body) para convertuirlo en json (dependerá cómo lo recibas y esté creado)
		const payload: unknown = req.body;
		// es unknown porque no es asignable a nada sin comprobar antes de qué tipo es
		// por lo que tengo que obligar a la validación de cualquier tipo

		/*
    los headers con x-... suelen ser eventos personalizados y que ponga ese github no significa
		que venha de ahí, tienes que hacer la verificación con la firma pero lo que dice este header
    es qué tipo de evento fue: issue, star, PR...
		*/
		const githubEvent = req.header("x-github-event") ?? "unknown";
		// const signature = req.header("x-hub-signature-256") ?? "unknown";
		// console.log(JSON.stringify(payload));

		let message: string = "";

		switch (githubEvent) {
			/*
			 el DTO va dentro del case porque cada evento tiene un payload distinto y todos 
			 entran por la misma URL. Lo único que los distingue es el header x-github-event. 
			 Crear el DTO antes del switch es elegir un validador sin saber todavía qué 
			 llegó → un issue validado como star siempre da 400.
			 */
			case "star": {
				const [error, githubStarDto] = GithubStarDTO.create(payload);
				if (!githubStarDto) return resp.status(400).json({ error });

				message = this.githubService.onStar(githubStarDto);

				break;
			}

			case "issues": {
				const [error, githubIssueDto] = GithubIssueDTO.create(payload);
				if (!githubIssueDto) return resp.status(400).json({ error });

				message = this.githubService.onIssue(githubIssueDto);

				break;
			}
			default:
				message = `Unknown event sent: ${githubEvent}`;
		}

		console.log({ message });

		try {
			await this.discordService.notify(message);
			return resp.status(202).send("Message Accepted");
		} catch (error) {
			return resp.status(500).json({ error: "internal server error" });
		}

		// resp.status(201).send("accepted");
	};
}
