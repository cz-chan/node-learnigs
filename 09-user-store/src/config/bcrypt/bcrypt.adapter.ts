import { createHmac } from "node:crypto";
import { compareSync, genSaltSync, hashSync } from "bcryptjs";
import { envs } from "../envs.ts";

export class BcryptAdapter {
	// HMAC con el pepper antes de bcrypt: así la password nunca pasa de 44 bytes
	// (bcrypt trunca a 72) y sin el secreto de entorno no se puede reproducir el hash
	private static peppered(password: string) {
		if (!envs.BCRYPT_PEPPER) return password; // si no la envio, es que no quiere pimienta

		return createHmac("sha256", envs.BCRYPT_PEPPER)
			.update(password)
			.digest("base64");
	}

	public static hash(password: string) {
		// número de vueltas del hash
		const salt = genSaltSync();
		return hashSync(BcryptAdapter.peppered(password), salt);
	}

	public static compare(password: string, hashed: string) {
		return compareSync(BcryptAdapter.peppered(password), hashed);
	}
}
