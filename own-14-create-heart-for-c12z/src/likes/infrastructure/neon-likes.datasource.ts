/*
  esto es el adapter (patrón adapter)

  referencia: 08.2-RESTFull-postgres/src/infrastructure/datasources/todo.datasource.implementation.ts

   implements y no extends:

  - extends = heredar. la clase hija RECIBE todo lo que tiene la madre
    (métodos con cuerpo, propiedades, constructor). existe en ejecución
    (instanceof → true), obliga a llamar a super() si la madre tiene
    constructor y solo se puede extender una clase.

    -> extends = "dame lo que tengas y dime qué me falta"

  - implements = cumplir una forma. la clase NO recibe nada: ts solo
    comprueba que tenga los mismos métodos con las mismas firmas. desaparece
    al compilar (instanceof → false) y se pueden implementar varias.
    te obliga a seguir un patrón pero tienes que escribirlo tú mismo

    -> implements = "solo dime qué me falta, yo lo escribo todo"

  LikesDatasource solo tiene firmas abstractas, sin nada con cuerpo ( { algo }) que
  heredar, así que extends no aportaría nada. implements dice justo lo que
  es: "neon CUMPLE el contrato". en los dos casos, si falta un método o una
  firma no cuadra, tsc da error.

  si tuviera algo como "saludar() { return "hola"; }" en LikeDatasource sería 
  más sencillo usar extends proque no tendría que volver a escribirlo, ya lo estoy
  heredando de la madre

  usaría extends si el contrato tuviera lógica común con cuerpo que todas
  las implementaciones compartieran (p. ej. un método que rellenase los 0).
*/

import type { ContentLikeDTO } from "../domain/dtos/content-like.dto.ts";
import type { LikesByPathsDTO } from "../domain/dtos/likes-by-paths.dto.ts";
import type { LikesBySectionDTO } from "../domain/dtos/likes-by-section.dto.ts";
import { LikesDatasource } from "../domain/likes.datasource.ts";
import {
	type LikeStatusSchema,
	type LikesCountSchema,
	type AddLikeSchema,
	likeStatusSchema,
} from "../domain/schema/likes.schemas.ts";
import { sql } from "../../lib/db.ts";

/*
  en estas clases es donde tengo que hacer las queries y el ÚNICO sitio donde
  se tiene que importar sql de Neon
*/

export class NeonLikesDatasource implements LikesDatasource {
	async getStatus(dto: ContentLikeDTO): Promise<LikeStatusSchema> {
		/*
      getStatus → { count, liked } de UN contenido para UN lector (GET /api/likes/:path)

      recibe el dto (ya validado por ContentLikeDTO.create) con:
      - dto.path:      "biblioteca/the-mom-test"   (decodificado, NFC, formato ok)
      - dto.visitorId: "aaaa…" o null              (null = el lector no tiene cookie)
    */

		/*
      1. count: cuántos likes tiene ESTE path (de todos los lectores)
        - ${dto.path} sin comillas: neon lo manda como parámetro ($1), no pegado
          en el sql → evita inyección
        - ::int porque count(*) es bigint y el driver lo devolvería como string
        - AS count: el nombre de la columna es la propiedad del objeto en js
		*/
		const countRows =
			await sql`SELECT count(*)::int AS count FROM likes WHERE path = ${dto.path}`;
		/*
		  sql siempre devuelve un array de filas → [ { count: 2 } ]. parse recibe 
      la fila 0 entera: si no existe (undefined) o count no es number, zod lanza 
      error aquí mismo. 
      
      con pick + parse, count es number desde esta línea, nunca any. evitamos problemas.
    */
		const { count } = likeStatusSchema
			.pick({ count: true })
			.parse(countRows[0]);

		/*
		 2. liked: ¿ESTE lector ha dado like a ESTE path?
		    por defecto false: si no hay cookie, el lector nunca ha dado like
		    (y ni siquiera hace falta consultar la db)
    */
		let liked = false;

		/*
		 3. si hay cookie, se PREGUNTA a la db. tener cookie no significa haber
		    dado like a este path: puede venir de un like a otro contenido.
		    ej: A dio like a biblioteca/the-mom-test, no a notas/the-mom-test
          → getStatus(notas/the-mom-test, A) tiene que dar liked: false
    */
		if (dto.visitorId !== null) {
			// EXISTS y no count(*): la pregunta es "¿hay alguna?", no "¿cuántas?".
			// para en cuanto encuentra una fila y devuelve directamente true/false
			const likedRows = await sql`
        SELECT EXISTS (
          SELECT 1 FROM likes WHERE path = ${dto.path} AND visitor_id = ${dto.visitorId}
        ) AS liked`;

			// liked es lo que diga la db ([ { liked: true } ] o [ { liked: false } ]), no true
			// por tener cookie. pick + parse → boolean, nunca any
			// paréntesis: sin const/let, JS leería las { } como un bloque de código
			({ liked } = likeStatusSchema.pick({ liked: true }).parse(likedRows[0]));
		}

		// 4. count y liked ya vienen validados por zod en cada query → ts sabe que
		// encajan con LikeStatusSchema; no hace falta otro parse como sí haría si no
		// vinieran validados
		// -> return likeStatusSchema.parse({ count, liked });
		return { count, liked };
	}
	async countByPaths(dto: LikesByPathsDTO): Promise<LikesCountSchema> {
		throw new Error("Method not implemented.");
	}
	async countBySection(dto: LikesBySectionDTO): Promise<LikesCountSchema> {
		throw new Error("Method not implemented.");
	}
	async addLike(dto: ContentLikeDTO): Promise<AddLikeSchema> {
		throw new Error("Method not implemented.");
	}
	async removeLike(dto: ContentLikeDTO): Promise<LikeStatusSchema> {
		throw new Error("Method not implemented.");
	}
}
