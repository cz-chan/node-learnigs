import { z } from "astro/zod";
import { REGEX } from "../../../config/regex.ts";
/*
  este DTO sirve para los tres endpoints que actúan sobre un contenido concreto,
  porque reciben exactamente la misma entrada:

  GET    /api/likes/biblioteca/the-mom-test     Cookie: visitor=…   (opcional)
  PUT    /api/likes/biblioteca/the-mom-test     Cookie: visitor=…   (opcional)
  DELETE /api/likes/biblioteca/the-mom-test     Cookie: visitor=…   (opcional)
         └────────── path en la URL ─────────┘   └─ cookie, puede no venir ─┘

  los datos son los mismos en las tres peticiones; lo único que cambia es qué hace
  cada endpoint con ellos. viene en las secciones 1, 4 y 5 de la API en docs.md.

  todo lo que llega aquí viene del cliente (navegador, curl…), así que no me fío
  de nada: se valida y se transforma antes de que llegue a la datasource.
*/

const likesSchema = z.object({
	/*
	  visitorId (cookie `visitor`):
	  la cookie puede no venir (el lector nunca dio like) o venir con basura.
	  en ambos casos se trata como "sin cookie" → null → `liked: false`, no un 400.

	  valor             z.uuid()   .nullable()   .catch(null)
	  "aaaaaaaa-..."      ✅          —          "aaaaaaaa-..."
	  undefined         ❌          ❌            null
	  "hola"            ❌          ❌            null

	  ojo: por el .catch(null) el mensaje de error nunca se muestra; queda como
	  documentación. además evita que un uuid inválido llegue a postgres, que
	  lanzaría "invalid input syntax for type uuid" (un 500).
	*/
	visitorId: z.uuid({ error: "the id must be a uuid" }).nullable().catch(null),

	/*
	  path (de la URL):
	  es un string cualquiera que manda el cliente, no lo he construido yo con
	  COLLECTION_SECTIONS. para que coincida con el que guarda la db (el de
	  ContentRoute.getPath) hay que dejarlo en la misma forma:

	  "behavior/dise%C3%B1o"  ──1. decode──▶  "behavior/diseño"  ──2. NFC──▶  "behavior/diseño" (forma única)
	*/
	path: z
		.string()
		.transform((value, context) => {
			/*
			  1. decodificar: el navegador codifica en la URL lo que no es ASCII
			  (ñ → %C3%B1). eso es lo normal, no un error.
			  decodeURIComponent LANZA si la codificación está rota ("%E0%A4%A"):
			  sin el try/catch esa excepción subiría y el endpoint daría un 500,
			  cuando la culpa es del cliente.
			*/
			try {
				return decodeURIComponent(value);
			} catch {
				// no lanzo nada ni decido el código http: solo apunto un issue y
				// safeParse devolverá success: false. el 400 se decide más adelante.
				context.issues.push({
					code: "custom",
					message: "invalid path format",
					input: value,
				});

				// z.NEVER: "esto no produce valor". su tipo es never, así que no
				// ensucia el tipo de salida; zod ya marcó el resultado como fallido.
				return z.NEVER;
			}
		})
		/*
		  2. normalizar a NFC: la misma letra puede llegar compuesta (ñ) o
		  descompuesta (n + ◌̃). se ven igual pero son strings distintos.
		  va DESPUÉS de decodificar: con "%C3%B1" NFC solo ve letras ascii y no
		  hace nada. normalize nunca lanza, por eso no necesita try/catch.
		  cada .transform recibe lo que devolvió el anterior.
		*/
		.transform((value) => value.normalize("NFC"))
		// después de transformar un posible error de url por los caracteres epsciales,
		// validamos que el path sea de la forma que quiero
		.pipe(z.string().regex(REGEX.contentPath, "invalid path format")),
});

// pasamos el schema a un type para que pueda validar el dto, sino sería una constante solo
type LikesSchema = z.infer<typeof likesSchema>;

// creo el DTO para verificar que llegan los tipos de datos adecuados
export class ContentLikeDTO {
	// recibe 2 strings (pero ya están validados con el LikesSchema)
	public readonly path: string;
	public readonly visitorId: string | null; // puede o no venir

	private constructor({ path, visitorId }: LikesSchema) {
		this.path = path;
		this.visitorId = visitorId;
	}

	static create(
		input: unknown,
	): [string, undefined] | [undefined, ContentLikeDTO] {
		// static create(input: unknown): [string?, ContentLikeDTO?] {

		// el input tiene que ser de tipo likeSchema
		const output = likesSchema.safeParse(input);
		const { success, data, error } = output;

		/*
      por cula de (o gracias a) exactOptionalPropertyTypes en el tsconfig,
      Type '[string | undefined]' is not assignable to type '[string?, ContentLikeDTO?]'
      por lo que en vez de poner como tipo de output a crear [string?, ContentLikeDTO?]
      tengo que poner [string, undefined] | [undefined, ContentLikeDTO]
    */

		// if (!success || !data) return ...
		// El || !data lo quito porque sobra: cuando success es false,
		// sales por ese return. Cuando es true, zod garantiza que data existe

		if (!success)
			return [error.issues[0]?.message ?? "invalid input", undefined];

		return [undefined, new ContentLikeDTO(data)];
	}
}
