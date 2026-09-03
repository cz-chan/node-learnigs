export interface SendEmailOpt {
	to: string | string[];
	from?: string;
	subject: string;
	htmlBody: string;
	attachments?: Attachments[];
	// si pongo "Attachments[] | null" se queja porque undefined se remplaza por [], null no. Null es null
	// si queiro null podría poner en sl sentInfo "attachments: attachments ?? [],"
}

export interface Attachments {
	filename: string;
	path: string;
}
