// esto es para resolver todas las llamadas a errores repetidas que tengo y evitar DRY

export class CustomError extends Error {
	public readonly statusCode: number;

	private constructor(statusCode: number, message: string) {
		super(message);
		this.statusCode = statusCode;
	}

	static badRequest(msg: string) {
		return new CustomError(400, msg);
	}

	static notFound(msg: string) {
		return new CustomError(404, msg);
	}

	static internal(msg = "Internal server error") {
		return new CustomError(500, msg);
	}
}
