/*
esta es la validación del id de mongo para las categorías y usuarios
que está pidiendo el products como validación para poder obtenerlos y crearlos
se puede hacer con la regex que tengo pero es débil porque quien sepa qué tipo de dato
es el propio id de mongo podría saltarse la restricción y acceder a el
*/

import mongoose from "mongoose";

export class IsMongoID {
	static isValid(id: string) {
		return mongoose.isValidObjectId(id);
	}
}
