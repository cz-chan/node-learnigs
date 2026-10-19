import { z } from "astro/zod";
import { contentPathSchema } from "./shared/content-path.schema.ts";
import { CustomError } from "../errors/CustomError.ts";
import { VALID_PATHS } from "../../../config/valid-paths.ts";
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
	path: contentPathSchema,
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
	): [CustomError, undefined] | [undefined, ContentLikeDTO] {
		// static create(input: unknown): [string?, ContentLikeDTO?] {

		// el input tiene que ser de tipo likeSchema
		const output = likesSchema.safeParse(input);
		const { success, data, error } = output;

		/*
      por cula de (o gracias a) exactOptionalPropertyTypes en el tsconfig,
      Type '[string | undefined]' is not assignable to type '[string?, ContentLikeDTO?]'
      por lo que en vez de poner como tipo de output a crear [string?, ContentLikeDTO?]
      tengo que poner [CustomError, undefined] | [undefined, ContentLikeDTO]
    */

		// if (!success || !data) return ...
		// El || !data lo quito porque sobra: cuando success es false,
		// sales por ese return. Cuando es true, zod garantiza que data existe

		if (!success)
			return [
				CustomError.badRequest(error.issues[0]?.message ?? "invalid input"),
				undefined,
			];

		/*
			para evitar problemas con la inyección de posibles paths basura, creo
			el VALID_PATHS que valida con astro que paths existen (no collections,
			eso lo hago manual prqeu es más fácil y rara vez cambiará)

			path basura biblioteca/abc
			path NO basusa biblioteca/the-mom-test

			si no valido este VALID_PATHS la única validación que tengo es que la 
			collection exista. por lo que tanto abc como the-mom-test sería paths
			vñaidos porque contienen la collection biblioteca. para evitar eso, valido
			el path (sería el id del contenido con el getColllection)
		*/
		if (!VALID_PATHS.has(data.path))
			return [CustomError.notFound("content not found"), undefined];

		return [undefined, new ContentLikeDTO(data)];
	}
}
