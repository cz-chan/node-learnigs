// https://www.npmjs.com/package/jsonwebtoken
// https://www.jwt.io/

import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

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

	// el T puede contener cualquier cosa, es un genérico pero no es = any o unknown, simplemente un hueco que
	//  se va a rellenar con aquello que vanga. Es decir, depende de lo que venga, tendrá un valor u otro
	public async validateToken<T>(
		token: string,
		// el troco está en este validador: le paso una función que recibe el
		// payload de tipo jwt.JwtPayload, y como ese payload (el decoded) es
		// de tipo jwt.JwtPayload, devuelve el genérico T o null ( sí viene payload,
		// pero con forma equivocada.)
		validate: (payload: jwt.JwtPayload) => T | null,
	): Promise<T | null> {
		return new Promise((resolve) => {
			jwt.verify(token, this.seed, (err, decoded) => {
				if (err || !decoded || typeof decoded === "string")
					// resuelve a null TODO menos cuando venga algo del tipo jwt.JwtPayload,
					// err = firma mala o token caducado; !decoded y string = casos raros del tipado
					return resolve(null);

				resolve(validate(decoded));
			});
		});
	}
}
