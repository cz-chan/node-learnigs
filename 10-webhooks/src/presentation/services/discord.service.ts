export class DiscordService {
	private readonly dicordWebhookuRL: string;

	constructor(dicordWebhookuRL: string) {
		this.dicordWebhookuRL = dicordWebhookuRL;
	}

	public async notify(message: string) {
		// este body y content es específico de discord. es algo que necesita
		const body = {
			content: message,
		};

		try {
			const response = await fetch(this.dicordWebhookuRL, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
			});

			if (!response.ok) {
				console.log("Error sending message to discord");
				return false;
			}

			return true;
		} catch (error) {
			console.log({ error });
			return false;
		}
	}
}
