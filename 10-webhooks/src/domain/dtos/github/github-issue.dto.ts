import type {
	GithubIssuePayload,
	Issue,
} from "../../interfaces/github/github-issue.interface.ts";
import type {
	Repository,
	Sender,
} from "../../interfaces/github/github-shared.interface.ts";

export class GithubIssueDTO {
	public readonly action: string;
	public readonly issueNumber: number;
	public readonly issueTitle: string;
	public readonly repositoryName: string;
	public readonly senderLogin: string;

	private constructor(
		action: string,
		issueNumber: number,
		issueTitle: string,
		repositoryName: string,
		senderLogin: string,
	) {
		this.action = action;
		this.issueNumber = issueNumber;
		this.issueTitle = issueTitle;
		this.repositoryName = repositoryName;
		this.senderLogin = senderLogin;
	}

	static create(
		data: unknown,
	): [string | undefined, undefined | GithubIssueDTO] {
		if (typeof data !== "object" || data === null)
			return ["payload must be an object", undefined];

		const { action, issue, repository, sender } = data as Record<
			keyof GithubIssuePayload,
			unknown
		>;

		/*
	al importar las distintas interfaces de issue, repository y sender, puedo 
	validar el tip0o de campo a través de un autocompletado y así evitar posibles
	errores de typos
	 */

		if (typeof action !== "string") return ["action is required", undefined];

		// issue validations

		if (typeof issue !== "object" || issue === null)
			return ["issue is required", undefined];

		// issue type -> Issue de github-issue.interface.ts
		const issueObj = issue as Record<keyof Issue, unknown>;

		if (typeof issueObj.number !== "number")
			return ["issue number is required", undefined];
		if (typeof issueObj.title !== "string")
			return ["issue title is required", undefined];

		// repo validations

		if (typeof repository !== "object" || repository === null)
			return ["repository is required", undefined];

		const repoObj = repository as Record<keyof Repository, unknown>;
		if (typeof repoObj.name !== "string")
			return ["repository.name is required", undefined];

		// sender validation

		if (typeof sender !== "object" || sender === null)
			return ["sender is required", undefined];

		const senderObj = sender as Record<keyof Sender, unknown>;
		if (typeof senderObj.login !== "string")
			return ["sender.login is required", undefined];

		return [
			undefined,
			new GithubIssueDTO(
				action,
				issueObj.number,
				issueObj.title,
				repoObj.name,
				senderObj.login,
			),
		];
	}
}
