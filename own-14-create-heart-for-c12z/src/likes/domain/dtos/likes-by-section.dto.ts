/*
  este dto es para validar que los paths que llegan existen y 
  cumplen con la "interfaz"/secciones que existen en COLLECTION_SECTIONS

  lo que llega es un único string, porque está validando "?section=" por
  lo que es única, no como en likes-by-paths.dto que estaba recibiendo 
  string[] con muchos posibles paths que a su vez incluían estas sections

  tengo que validar el path a través de content-path.schema para no
  romper nada con carácteres especiales y después validar que cumplen con 
  el COLLECTION_SECTIONS
*/

import { z } from "astro/zod";
import { contentPathSchema } from "./shared/content-path.schema.ts";
import { COLLECTION_SECTIONS } from "../../../config/collection-keys.ts";
import { CustomError } from "../errors/CustomError.ts";

const sectionSchema = z.object({
	section: z
		.string()
		/*
		tener un .transform((section) => section.split("=")[1]) no está bien porque 
    cuando hago la petición  url.searchParams.get("section"), ya me devuelve 
    el valor que hay después del "?section=" y no el "?secion=biblioteca" por ejemplo
    por lo que sería innecesario y encima, al coger la posición 1, como creía que 
    funcionaba estaba bien pq coge lo que hay después del = (a la derecha) pero
    al no haber nada, dará undefined
    */

		.pipe(contentPathSchema)
		/*
       el .refine va después del contentPathSchema para evitar que las urls no
       estén normalizadas antes de compararlas con las que tengo ya que las míias están 
       "bien" escritas y tienen o pueden temer carácteres especiales

       "behavior/dise%C3%B1o" === "behavior/diseño" → false  (sin normalizar: 400 aunque sea válida)
        decode + NFC → "behavior/diseño"            → true 
    */
		.refine(
			(value) => Object.values(COLLECTION_SECTIONS).includes(value),
			"invalid input. data must be a valid section",
			/*
        Si no le pones mensaje, zod no devuelve "el error completo" ni filtra nada: 
        devuelve un genérico, "Invalid input". 
        El mensaje propio se pone para que el cliente sepa qué ha fallado (que no es una sección válida)
      */
		),
});

type SectionSchema = z.infer<typeof sectionSchema>;

export class LikesBySectionDTO {
	public readonly section: string;

	private constructor({ section }: SectionSchema) {
		this.section = section;
	}

	static create(
		input: unknown,
	): [CustomError, undefined] | [undefined, LikesBySectionDTO] {
		const output = sectionSchema.safeParse(input);
		const { data, success, error } = output;

		if (!success)
			return [
				CustomError.badRequest(
					error.issues[0]?.message ??
						"invalid input. data must be a valid section.",
				),
				undefined,
			];

		return [undefined, new LikesBySectionDTO(data)];
	}
}
