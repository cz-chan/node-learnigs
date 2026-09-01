// forma común de usar errores en api rest con usuarios y auth

export class CustomError extends Error {
	public readonly statusCode: number;
	public readonly message: string;

	/*
  se puede hacer privado para que solo se pueda mandar los mensajes e instancias desde los métodos estáticos
	*/
	private constructor(statusCode: number, message: string) {
		super(message);
		this.statusCode = statusCode;
		this.message = message;
	}

	static badRequest(message: string) {
		return new CustomError(400, message);
	}
	static unauthorized(message: string) {
		return new CustomError(401, message);
	}
	static forbidden(message: string) {
		return new CustomError(403, message);
	}
	static notFound(message: string) {
		return new CustomError(404, message);
	}
	static internalServer(message: string) {
		/*
		esto sería útil guardarlo en winston o algún loggger porque son 
		errores de servidor qeu son útiles tener bajo control para revisar
		*/
		// console.log(message)
		return new CustomError(500, message);
	}
}
