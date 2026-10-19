/*
  en la docs.md el path llega como una cadena de strings separados por comas.
  el trabajo de este dto es verificar que esa cadena al hacer el split y 
  serpararlo en un array de paths, cumplan con el content-path.schema.ts

  este dto recibe un string y devuelve un string[] verificado
*/

import { z } from "astro/zod";
import { contentPathSchema } from "./shared/content-path.schema.ts";
import { CustomError } from "../errors/CustomError.ts";

const pathsSchema = z.object({
	paths: z
		.string()
		.transform((values) => values.split(",")) // lo transformas a un array de strings
		.pipe(z.array(contentPathSchema).min(1).max(50)) // validas que cumple el contentPathSchema
		// devolvemos un set para evliminar los duplicados pero después de haber parseado la data
		// y hacemos el spread para volver a transformarlo en el array
		.transform((paths) => [...new Set(paths)]),
});

type PathsSchema = z.infer<typeof pathsSchema>;

export class LikesByPathsDTO {
	public readonly paths: string[];

	private constructor({ paths }: PathsSchema) {
		this.paths = paths;
	}

	static create(
		input: unknown,
	): [CustomError, undefined] | [undefined, LikesByPathsDTO] {
		// tenemos que hacer que el input satisfaga el schema de zod por lo que le decimos que
		// es obligatorio que parsee ese input a un const output: z.ZodSafeParseResult<{paths: string[];}>
		const output = pathsSchema.safeParse(input);

		const { success, data, error } = output;

		if (!success)
			return [
				// si no saco el mensaje de error siermpe será genérico
				CustomError.badRequest(
					error.issues[0]?.message ??
						"invalid input. data must be a valid paths.",
				),
				undefined,
			];

		return [undefined, new LikesByPathsDTO(data)];
	}
}
