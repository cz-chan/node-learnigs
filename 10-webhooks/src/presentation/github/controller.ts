import type { Request, Response } from "express";
import type { GithubService } from "../services/github.service.ts";
import { GithubStarDTO } from "../../domain/dtos/github/github-star.dto.ts";

export class GithubController {
	private readonly githubService: GithubService;

	constructor(githubService: GithubService) {
		this.githubService = githubService;
	}

	public webhookHandler = async (req: Request, resp: Response) => {
		// la maypría de gente mandan el body en la req como un string por lo que tendrás que hacer
		// JSON.parse(body) para convertuirlo en json (dependerá cómo lo recibas y esté creado)
		const payload: unknown = req.body;
		// es unknown porque no es asignable a nada sin comprobar antes por lo que el obligo
		// al propio compilador a validar por lo que creo una función que valide los tipos de star

		const [error, githubStarDto] = GithubStarDTO.create(payload);
		if (!githubStarDto) return resp.status(400).json({ error });

		/*
    los headers con x-... suelen ser eventos personalizados y que ponga ese github no significa
		que venha de ahí, tienes que hacer la verificación con la firma pero lo que dice este header
    es qué tipo de evento fue: issue, star, PR...
		*/
		const githubEvent = req.header("x-github-event") ?? "unknokn";
		// const signature = req.header("x-hub-signature-256") ?? "unknokn";
		// console.log(JSON.stringify(payload));

		let message: string = "";

		switch (githubEvent) {
			case "star":
				message = this.githubService.onStar(githubStarDto);
				break;

			default:
				message = `Unkown event ${githubEvent}`;
		}

		console.log({ message });

		resp.status(201).send("acepted");
	};
}
