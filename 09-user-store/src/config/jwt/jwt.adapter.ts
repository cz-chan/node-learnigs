// https://www.npmjs.com/package/jsonwebtoken
// https://www.jwt.io/

import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

export class JWTGenerator {
	/*
  DI -> si no las necesitos, puedes trabajar con métodos estáticos
  y no hace falta constructo que inicialice nada
	*/
	// constructor() {}

	// el payload va firmado pero NO cifrado: solo identificadores, nunca datos sensibles
	static async generateToken(
		payload: object,
		duration: SignOptions["expiresIn"] = "2h",
	) {
		// los JWT suelen tener una vida útil corta por si se ven comprometidos ≈ 2h

		return new Promise((resolve, reject) => {
			// una de las cosas más importantes es esa SEED. Si se ve comprometida es OBLIGATORIO que la cambies
			jwt.sign(payload, "SEED", { expiresIn: duration }, (err, token) => {
				if (err) return resolve(null);
				return resolve(token);
			});
		});
	}

	static async validateToken<T>(token: string): Promise<T | null> {
		return null;
	}
}
