export class DiscordService {
	private readonly dicordWebhookuRL: string;

	constructor(dicordWebhookuRL: string) {
		this.dicordWebhookuRL = dicordWebhookuRL;
	}

	public async notify(message: string) {
		// este body y content es específico de discord. es algo que necesita
		const body = {
			content: message,
			// esto es secundario pero si quisieras mandar una foto
			// embeds: [
			// 	{
			// 		// es obligatorio que la imagen se vea en el browser si la pegas, sino no funciona
			// 		image: {url: 'https://image.url'}
			// 	}
			// ]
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
