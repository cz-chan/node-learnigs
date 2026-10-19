/*
  es una clase abstracta porque es un simple contrato que dice qué hacer un
  datasource de likes sin decir cómo. Esto lo hacemos para que los endpoints
  dependan de esta clase abstracta y no de Neon. 

  Esto nos permite no estar atados a Neon o a cualquier db
  ejemplo: 08.2-RESTFull-postgres/src/domain/datasources/todo.datasource.ts
*/

import type { ContentLikeDTO } from "./dtos/content-like.dto.ts";
import type { LikesByPathsDTO } from "./dtos/likes-by-paths.dto.ts";
import type { LikesBySectionDTO } from "./dtos/likes-by-section.dto.ts";
import type {
	AddLikeSchema,
	LikesCountSchema,
	LikeStatusSchema,
} from "./schema/likes.schemas.ts";

// las clases abstractas son CONTRATOS. SOLO tienen firmas que otros deben cumplir
export abstract class LikesDatasource {
	// devuelven una promesa con ese tipo de dato porque estamos hablando con la db

	abstract getStatus(dto: ContentLikeDTO): Promise<LikeStatusSchema>;

	/**
	 * este método devuelve TODOS los paths que el usuario pide (estos son los paths que se
	 * encuentran en la home) y tiene un máximo de 50
	 *
	 * y devuelve un objeto con esos paths (keys) y la cantidad de likes (values)
	 * que tengan en la db
	 *
	 * en caso de pedir un path que no esté en la db, significaría que aún no
	 * tiene ningún like por lo que este saldrá con un 0 en vez de omitir
	 * el path y solo devolver los que existan.
	 */
	abstract countByPaths(dto: LikesByPathsDTO): Promise<LikesCountSchema>;

	/**
	 * este método devuelve TODOS los paths que se encuentren en cada una de
	 * las secciones con al menos un like.
	 *
	 * en caso de no tener like, el cliente (frontend) pintará un 0
	 *
	 * la diferencia con countByPaths es que este no devuelve paths concretos
	 * sino todas las rows que cumplan la sección que se le ha pedido.
	 */
	abstract countBySection(dto: LikesBySectionDTO): Promise<LikesCountSchema>;

	/**
	 * añade el like del lector actual al path (PUT).
	 *
	 * el ContentLikeDTO admite visitorId null porque es lo que llega del
	 * navegador cuando el lector no tiene cookie (nunca ha dado like). para
	 * getStatus y removeLike eso es válido: sin visitor no hay like que leer
	 * ni que borrar.
	 *
	 * pero addLike crea una fila (path, visitor_id) y visitor_id es NOT NULL en la db:
	 * no se puede guardar un like si no hay un id de visitor. por eso aquí visitorId NUNCA
	 * llega null, se crea antes de que el método se lance: si no había cookie, el endpoint
	 * genera el uuid ANTES de llamar a este método y crea un dto nuevo con él (decisión 1a que
	 * conllevaba compartir el ContentLikeDTO para los métodos add, get y delete y no tener
	 * uno específico para addLike como AddLikeDTO).
	 *
	 *   PUT sin cookie → visitorId: null
	 *     → endpoint: crypto.randomUUID() → "a1b2…"
	 *     → ContentLikeDTO.create({ path, visitorId: "a1b2…" })
	 *     → addLike(dto)                      ← ya con valor
	 *     → endpoint: Set-Cookie: visitor=a1b2…
	 *
	 * si aun así llega null, la implementación lanza un error (es un bug del
	 * endpoint, no una entrada del cliente).
	 *
	 * devuelve:
	 * - created: true si la fila es nueva (201) o false si ya existía
	 *   (ON CONFLICT DO NOTHING → 200).
	 * - count: el total de likes del path, ya contando este.
	 * - liked: siempre true después de un PUT.
	 */
	abstract addLike(dto: ContentLikeDTO): Promise<AddLikeSchema>;

	/**
	 * elimina el like que previamente le dio a ese contenido en contreto (DELETE)
	 *
	 * el ContentLikeDTO admite visitorId null porque es lo que llega del
	 * navegador cuando el lector no tiene cookie (nunca ha dado like). para
	 * removeLike y getStatus eso es válido: sin visitor no hay like que leer
	 * ni que borrar.
	 *
	 * en el caso extremo de que un usuario haya hecho algún like y luego los haya
	 * quitado, mi db NUNCA mantendrá a ese usuario como iedentificado porque habrá
	 * borrado todas las filas con ese uuid.
	 *
	 * recibe un dto:
	 * 	- path: el contenido donde se encuentra el usaurio y quiere quitar like
	 * 	- visitorId: el uuid que identifica al usuario o null si no ha dado nunca un like
	 *
	 * devuelve (siempre 200: borre o no, el resultado es el mismo):
	 * 	- liked: false
	 * 		- al borrar la fila de la db
	 * 		- si el usuario no tenía previamente un like
	 * 		- sin una cookie
	 * 	- count: nueva cantidad de likes (después de haber quitado el suyo)
	 */
	abstract removeLike(dto: ContentLikeDTO): Promise<LikeStatusSchema>;
}
