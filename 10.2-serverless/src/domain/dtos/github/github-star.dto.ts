// necesito el dto para poder validar lo que viene en el payload de github
// cuando se hace click sobre la estrella. según github la interface siempre es

import type { GithubStarPayload } from "../../interfaces/github/github-star.interface.ts";

// la misma por lo qeu puedo validar qué viene en comparacón a lo que ellos me dan
export class GithubStarDTO {
	public readonly action: string;
	public readonly starredAt: Date | null;
	public readonly repositoryName: string;
	public readonly senderLogin: string;

	private constructor(
		action: string,
		starredAt: Date | null,
		repositoryName: string,
		senderLogin: string,
	) {
		this.action = action;
		this.starredAt = starredAt;
		this.repositoryName = repositoryName;
		this.senderLogin = senderLogin;
	}

	static create(
		data: unknown,
	): [string | undefined, undefined | GithubStarDTO] {
		if (typeof data !== "object" || data === null)
			return ["payload must be an object", undefined];

		// el tipo de dato que me viene de github (esto lo he sacado de github webhooks)
		const obj = data as Record<keyof GithubStarPayload, unknown>;

		if (typeof obj.action !== "string")
			return ["action is required", undefined];

		let starredAt: Date | null = null;
		if (obj.starred_at !== null) {
			if (typeof obj.starred_at !== "string")
				return ["invalid starred_at", undefined];
			const date = new Date(obj.starred_at);
			if (Number.isNaN(date.getTime()))
				return ["invalid starred_at", undefined];
			starredAt = date;
		}

		if (typeof obj.repository !== "object" || obj.repository === null)
			return ["repository is required", undefined];
		const repository = obj.repository as Record<string, unknown>;
		if (typeof repository.name !== "string")
			return ["repository.name is required", undefined];

		if (typeof obj.sender !== "object" || obj.sender === null)
			return ["sender is required", undefined];
		const sender = obj.sender as Record<string, unknown>;
		if (typeof sender.login !== "string")
			return ["sender.login is required", undefined];

		return [
			undefined,
			new GithubStarDTO(obj.action, starredAt, repository.name, sender.login),
		];
	}
}
