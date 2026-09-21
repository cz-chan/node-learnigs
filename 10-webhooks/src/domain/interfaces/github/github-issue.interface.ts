import type { Repository, Sender } from "./github-shared.interface.ts";

export interface GithubIssuePayload {
	action: string;
	issue: Issue;
	repository: Repository;
	sender: Sender;
}

export interface Issue {
	url: string;
	repository_url: string;
	labels_url: string;
	comments_url: string;
	events_url: string;
	html_url: string;
	id: number;
	node_id: string;
	number: number;
	title: string;
	user: Sender;
	labels: any[];
	state: string;
	locked: boolean;
	assignees: any[];
	milestone: null;
	comments: number;
	created_at: Date;
	updated_at: Date;
	closed_at: null;
	assignee: null;
	author_association: string;
	active_lock_reason: null;
	sub_issues_summary: SubIssuesSummary;
	issue_dependencies_summary: IssueDependenciesSummary;
	body: string;
	reactions: Reactions;
	timeline_url: string;
	performed_via_github_app: null;
	state_reason: null;
	pinned_comment: null;
}

interface IssueDependenciesSummary {
	blocked_by: number;
	total_blocked_by: number;
	blocking: number;
	total_blocking: number;
}

interface Reactions {
	url: string;
	total_count: number;
	"+1": number;
	"-1": number;
	laugh: number;
	hooray: number;
	confused: number;
	heart: number;
	rocket: number;
	eyes: number;
}

interface SubIssuesSummary {
	total: number;
	completed: number;
	percent_completed: number;
}
