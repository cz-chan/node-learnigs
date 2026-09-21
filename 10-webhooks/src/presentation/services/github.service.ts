import type { GithubIssueDTO } from "../../domain/dtos/github/github-issue.dto.ts";
import type { GithubStarDTO } from "../../domain/dtos/github/github-star.dto.ts";

export class GithubService {
	// lo relacionado a dar/quitar estrellas de github
	public onStar(githubDto: GithubStarDTO): string {
		let message: string = "";

		const { starredAt, action, repositoryName, senderLogin } = githubDto;
		// console.log(githubDto);

		if (starredAt) {
			message = `User ${senderLogin} ${action} star on ${repositoryName} repo.`;
		} else {
			message = `User ${senderLogin} remove star on ${repositoryName} repo.`;
		}

		return message;
	}

	public onIssue(githubIssueDto: GithubIssueDTO): string {
		let message: string = "";

		const { action, issueNumber, issueTitle, repositoryName, senderLogin } =
			githubIssueDto;

		// las acciones que pueden pasar dependen de github. tiene creadas aquello que puede pasar
		// https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
		if (action === "opened") {
			message = `An issue on '${repositoryName}' repo was opened with this title: ${issueTitle}`;
			// console.log({ message });

			return message;
		}
		if (action === "closed") {
			message = `An issue with title '${issueTitle}' was closed by ${senderLogin} user on '${repositoryName}' repo`;
			// console.log({ message });

			return message;
		}
		if (action === "reopened") {
			message = `An issue with title '${issueTitle}' was reopened by ${senderLogin} user on '${repositoryName}' repo`;
			// console.log({ message });

			return message;
		}

		return `Unhanded action for the issue event on ${repositoryName} repo`;
	}
}
