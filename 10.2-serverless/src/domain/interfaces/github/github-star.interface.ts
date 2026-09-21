import type { Repository, Sender } from "./github-shared.interface.ts";

export interface GithubStarPayload {
	action: string;
	starred_at: Date;
	repository: Repository;
	sender: Sender;
}
