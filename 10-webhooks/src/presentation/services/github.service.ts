import type { GithubStarPayload } from "../../domain/interfaces/github/github-star.interface.ts";

export class GithubService {
	onStar(payload: GithubStarPayload): string {
		let message = "";
		const { starred_at } = payload;

		console.log(starred_at);

		return message;
	}
}
