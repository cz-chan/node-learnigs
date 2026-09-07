import type { Request, Response } from "express";

export class GithubController {
	constructor() {}

	public webhookHandler = async (req: Request, resp: Response) => {
		// la maypría de gente mandan el body en la req como un string por lo que tendrás que hacer
		// JSON.parse(body) para convertuirlo en json (dependerá cómo lo recibas y esté creado)
		const payload = req.body;

		/*
    los headers con x-... suelen ser eventos personalizados y que ponga ese github no significa
		que venha de ahí, tienes que hacer la verificación con la firma pero lo que dice este header
    es qué tipo de evento fue: issue, star, PR...
		*/
		const githubEvent = req.header("x-github-event") ?? "unknokn";
		// const signature = req.header("x-hub-signature-256") ?? "unknokn";
		// console.log(JSON.stringify(payload));

		resp.status(201).send("acepted");
	};
}
