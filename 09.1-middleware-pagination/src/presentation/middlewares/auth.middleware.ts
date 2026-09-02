/*
los middlewares no son más que funciones que se colocan delante de algo, 
en este caso de la ruta a la cual se quiere acceder, para que ejecute cierto 
código. En este caso, el middleware como es de authentication, busca validar 
el toquen del usuario qeu está pidiendo la category, si no existe o no es válido 
el token, no le deberá dejar acceder al contenido que devuelve al ruta /api/categories
*/

import type { NextFunction, Request, Response } from "express";
import { JWTGenerator } from "../../config/jwt/jwt.adapter.ts";
import { envs } from "../../config/envs.ts";
import { UserModel } from "../../data/mongodb/models/user.model.ts";
import { UserEntity } from "../../domain/entities/user.entity.ts";

/**
 * Como req.body.user = {algo} está deprecado en la v5 de Express, necesito pasar/guardar
 * este usuario en el Locals de la response. Esta viene tipa da como:
 *
 * -> interface Response<ResBody = any, Locals extends Record<string, any> = Record<string, any>>
 *
 * El ResBody lo pongo como any para pasar al siguiente elemento que es el Locals, lo que interesa.
 * aquí es donde tengo que guardar el usuario que será de tipo UserEntity por eso creo primero
 * el type AuthLocals y después le doy el tipo en la "resp: Response<>"
 */

export type AuthLocals = { user: UserEntity };

export class AuthMiddleware {
	// si no necesitas DI, no se crea un contructor y por lo que simplemente es un método static

	static async validateJWT(
		req: Request,
		resp: Response<any, AuthLocals>,
		next: NextFunction,
	) {
		/*
    el header Authorization es un "header estándar donde viaja la credencial. Es decir, cuando 
    vayas a hacer la petición, lo que estás buscando que venga y validar es el token con el 
    nombre "Authorization" aunque te puedes crear los tuyos personalizados estilo "x-token"
    */
		const authoritation = req.header("Authorization");

		if (!authoritation)
			return resp.status(401).json({ error: "No token provided" });

		/*
    este .startsWith('Bearer ') es el standard de como llega el token en los headers:
    --header 'Authorization: Bearer {tu_JWT}'
    Siendo este Bearer el esquema de autenticación HTTP pero no tiene nada que ver con que 
    el token sea un JWT. El JWT es simplemente el FORMATO del token (RFC 7519).

    La palabra Bearer es literalmente eso, un prefijo que le dice al server "esto es 
    una credencial de portador"
    */
		if (!authoritation.startsWith("Bearer "))
			return resp.status(401).json({ error: "Invalid Bearer token" });

		/*
    cojo la segunda posición del arreglo que me viene en el header spliteada por el espacio:
    'Bearer {tu_JWT}', yo me quiero quedar con la última posición, es decir,
    con el {tu_JWT}. Puedes usar el .at(1) porque sabes que solo vienen 2 cosas
    y el token está en la segunda o usar el .at(-1) porque sabes el token es 
    lo último que llega en la petición.

    para evitar arrastrar un undefined en el token y qeu siempre llegue algo, pones ""
		*/

		const token = authoritation.split(" ").at(1) || "";

		/*
    haz siempre {} dentro del trycatch pq es un error que quieres encontrar 
    y arreglar cuanto antes
		*/
		try {
			// necesitas pasarle el seed y como estás en presentation, PUEDES hacerlo, sino sería dependencia oculta
			const jwt = new JWTGenerator(envs.JWT_SEED);
			const payload = await jwt.validateToken<{ id: string }>(
				token,
				(payload) =>
					typeof payload.id === "string" ? { id: payload.id } : null,
			);

			if (!payload) return resp.status(401).json({ error: "Invalid token" });

			const user = await UserModel.findById(payload.id); // buscas al user pero pueden pasar varias cosas

			// que el user no existe -> es 404 porque estamos enviando un JWT que existe y un user que no...
			if (!user)
				return resp.status(401).json({ error: "Bad request with token user" });

			/*
			El user validado va en res.locals, NO en req.body.

			req.* describe lo que mandó el CLIENTE. res.locals describe lo que ha ido
			decidiendo el SERVIDOR durante este request. Aquí no estoy leyendo al
			usuario, lo estoy estableciendo -> es una conclusión mía, va en response.

			Además req.body era un bug real: en Express 5 req.body es undefined si no
			hubo cuerpo parseado, así que en un GET el "req.body.user = ..." lanzaba
			TypeError, caía al catch y devolvía un 500 con token y user válidos.

			res.locals lo crea Express nuevo en cada request y muere al enviar la
			respuesta: no se comparte entre peticiones. (Eso es app.locals, que vive
			toda la app - meter ahí el user sería filtrar la sesión entre usuarios.)
			*/

			// req.body.user = user; -> está deprecada en express v5
			// req.body.user = UserEntity.fromObj(user); -> deprecada en express v5
			// https://expressjs.com/en/5x/api/response/#reslocals
			resp.locals.user = UserEntity.fromObj(user);

			/*
			 el next() siempre debe estar en el middleware pq le dices al AuthMiddleware que
			 YA HAS ACABADO de validar y puede continuar o con otro middleware u otra ruta
			*/
			next();
		} catch (error) {
			console.log(error); // debería ir con Wisnton o algún logger
			// como no debería pasar, lo manejas como 500
			resp.status(500).json({ error: "Internal server error" });
			/*
      si trabajas en peticiones HTTP, por lo general el error sin errores que
      no controlas tú sino el framework
      */
		}
	}
}
