import { regex } from "../../../config/regex.ts";

export class RegisterUserDTO {
	public readonly name: string;
	public readonly email: string;
	public readonly password: string;

	// lo hago privado porqeu solo se puede mandar a través del método create
	private constructor(name: string, email: string, password: string) {
		this.name = name;
		this.email = email;
		this.password = password;
	}

	static create(
		object: // {[key: string]: any};
			Record<string, unknown> | undefined,
	): [string | undefined, undefined | RegisterUserDTO] {
		// tengo que poner "| undefined" y no "string?" por typescript, por el exactOptionalPropertyTypes: true

		const { name, email, password } = object ?? {};

		/**
		 * si pusiera el object de tipo {[key: string]: any};, me vastaría con un
		 * if (!name) return ["Missing name", undefined]; porque unknown no es asignable
		 * a un string. Es mas verboso pero no tiene el tipo any que puede ser más correcto
		 */
		if (typeof name !== "string" || !name) return ["Missing name", undefined];

		if (typeof email !== "string" || !email)
			return ["Missing email", undefined];
		// validación con regex ya que puede venir pero no ser válido
		if (!regex.email.test(email)) return ["Email is not valid", undefined];

		if (typeof password !== "string" || !password)
			return ["Missing password", undefined];
		if (!regex.password.test(password)) return ["Password to short", undefined];

		return [undefined, new RegisterUserDTO(name, email, password)];
	}
}
