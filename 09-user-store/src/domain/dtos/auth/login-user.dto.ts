import { regex } from "../../../config/regex.ts";

export class LoginUserDTO {
	// un login solo necesita email y password
	public readonly email: string;
	public readonly password: string;

	private constructor(email: string, password: string) {
		this.email = email;
		this.password = password;
	}

	static create(
		object: Record<string, unknown> | undefined,
		// para tipos, me gusta más unknown que any, es más seguro y hasta que no compruebas el tipo, peta
	): [string | undefined, undefined | LoginUserDTO] {
		const { email, password } = object ?? {};

		// validas si viene y es de buen tipo tanto email como password
		if (typeof email !== "string" || !email)
			return ["Missing email", undefined];
		// validación con regex ya que puede venir pero no ser válido
		if (!regex.email.test(email)) return ["Email is not valid", undefined];

		if (typeof password !== "string" || !password)
			return ["Missing password", undefined];
		if (!regex.password.test(password)) return ["Password to short", undefined];

		return [undefined, new LoginUserDTO(email, password)];
	}
}
