// https://www.npmjs.com/package/jsonwebtoken
// https://www.jwt.io/

import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { envs } from "../envs.ts";

/*
para "evitar" dependencias ocultas puedes hacerlo con const y así, 
aunque no sea del todo correcto, le dices a otros dev que necesitan 
de esa variable o lo correcto, usar el constructor para que reciba dicha 
dependencia y pasar los métodos estáticos a "normales" (aka public)

const SWT_SEED = envs.JWT_SEED;
*/

export class JWTGenerator {
	/*
  DI -> si no las necesitos, puedes trabajar con métodos estáticos
  y no hace falta constructo que inicialice nada pero como sí quiero
	usar DI para poder pasar el JWT sin dependencias ocultas
	*/

	private readonly seed: string;

	constructor(seed: string) {
		this.seed = seed;
	}

	// -> paso de private sasync... a public... por el constructor
	// el payload va firmado pero NO cifrado: solo identificadores, nunca datos sensibles
	public async generateToken(
		payload: object,
		duration: SignOptions["expiresIn"] = "2h",
	) {
		// los JWT suelen tener una vida útil corta por si se ven comprometidos ≈ 2h

		return new Promise((resolve, reject) => {
			// una de las cosas más importantes es esa SEED. Si se ve comprometida es OBLIGATORIO que la cambies
			jwt.sign(payload, this.seed, { expiresIn: duration }, (err, token) => {
				if (err) return resolve(null);
				return resolve(token);
			});
		});
	}

	public async validateToken<T>(token: string): Promise<T | null> {
		throw new Error("Function not implemented yet!");
		return null;
	}
}
