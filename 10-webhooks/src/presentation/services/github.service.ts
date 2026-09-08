import type { GithubStarDTO } from "../../domain/dtos/github/github-star.dto.ts";

export class GithubService {
	// lo relacionado a dar/quitar estrellas de github
	public onStar(githubDto: GithubStarDTO): string {
		let message: string = "";

		const { starredAt, action, repositoryName, senderLogin } = githubDto;
		console.log(githubDto);

		if (starredAt) {
			message = `User ${senderLogin} ${action} star on ${repositoryName} repo.`;
		} else {
			message = `User ${senderLogin} remove star on ${repositoryName} repo.`;
		}

		return message;
	}
}
