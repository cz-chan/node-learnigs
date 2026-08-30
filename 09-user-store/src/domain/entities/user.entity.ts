/*
el objetivo de este file es crear el usuario que se devuelve cuando se pregunta 
por él y no depender del propio usuario de mongoose para no estar atado a ese servicio
*/

import { CustomError } from "../errors/custom.error.ts";

export class UserEntity {
	/**
	 * public = visibilidad -> es el por defecto y significa que puede ser accesible fuera de la clase
	 * (también están private -> solo accedes dentro de la propia clase y protected -> puedes acceder
	 * dentro de la calse y en las instancias qeu crees de esta)
	 *
	 * readonly = no modificacion -> asignable solo en la declaración o dentro del constructor. Cualquier
	 * user.name = "algo" falla en compilación porque no es permitido
	 */

	constructor(
		public readonly id: string,
		public readonly name: string,
		public readonly email: string,
		public readonly emailValidated: boolean,
		public readonly password: string,
		public readonly role: string[],
		public readonly avatar?: string, // los opcionales simpre los últimos, sino peta
	) {}

	static fromObj(object: { [key: string]: any }) {
		// el "_id" es el id que manda mongo y "id" es el que tú creas
		const { id, _id, name, email, emailValidated, password, role, avatar } =
			object; //! ojo al orden con el que lo devuelves !**1

		// validas si vienen las propiedades
		if (!_id && !id) {
			throw CustomError.badRequest("Missing ID");
		}
		if (!name) {
			throw CustomError.badRequest("Missing name");
		}
		// el email debe ser validado como email, y no como string (Regex)
		if (!email) {
			throw CustomError.badRequest("Missing email");
		}
		if (emailValidated === undefined) {
			// se hace de esta forma porque es un boolean
			throw CustomError.badRequest("Missing email validation");
		}
		if (!password) {
			throw CustomError.badRequest("Missing password");
		}
		if (!role) {
			throw CustomError.badRequest("Missing role");
		}

		//! tienes que devolverlo en el orden con el cual se está deconstrutendo !**1
		return new UserEntity(
			id || _id,
			name,
			email,
			emailValidated,
			password,
			role,
			avatar,
		);
	}
}
