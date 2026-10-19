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

import { z } from "astro/zod";
import { sql } from "../../lib/db.ts";

import type { ContentLikeDTO } from "../domain/dtos/content-like.dto.ts";
import type { LikesByPathsDTO } from "../domain/dtos/likes-by-paths.dto.ts";
import type { LikesBySectionDTO } from "../domain/dtos/likes-by-section.dto.ts";
import { LikesDatasource } from "../domain/likes.datasource.ts";
import {
	type LikeStatusSchema,
	type LikesCountSchema,
	type AddLikeSchema,
	likeStatusSchema,
	addLikeSchema,
} from "../domain/schema/likes.schemas.ts";
import { CustomError } from "../domain/errors/CustomError.ts";

/*
  en estas clases es donde tengo que hacer las queries y el ÚNICO sitio donde
  se tiene que importar sql de Neon
*/

export class NeonLikesDatasource implements LikesDatasource {
	async getStatus(dto: ContentLikeDTO): Promise<LikeStatusSchema> {
		// este método también hace la función de getPathById -> cogiendo un único contenido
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
      y en el countRows ponemos la primera posición [0], porque al ser una array de un
      elemento, SOLO queremos el primero, es el único que hay, si no lo pusieras, 
      la segunda iteración del count sería sobre undefined porque countRows es tipio
      Record<string, any>[] -> y queremos devolver el count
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
			liked = likeStatusSchema.pick({ liked: true }).parse(likedRows[0]).liked;
		}

		// 4. count y liked ya vienen validados por zod en cada query → ts sabe que
		// encajan con LikeStatusSchema; no hace falta otro parse como sí haría si no
		// vinieran validados
		// -> return likeStatusSchema.parse({ count, liked });
		return { count, liked };
	}

	/*
    otra opción más eficiente de getStatus sería con una única query:

    async getStatus(dto: ContentLikeDTO): Promise<LikeStatusSchema> {
      const rows = await sql`
        SELECT
          count(*)::int AS count,
          count(*) FILTER (WHERE visitor_id = ${dto.visitorId}) > 0 AS liked
        FROM likes
        WHERE path = ${dto.path}
      `;

      return likeStatusSchema.parse(rows[0]);
    }
  */

	async countByPaths(dto: LikesByPathsDTO): Promise<LikesCountSchema> {
		/*
      este método traduce entre 3 formas de los mismos datos:

        1. lo que pide el cliente (dto.paths): string[]
           -> ["biblioteca/the-mom-test", "biblioteca/la-sociedad-del-cansancio"]
        2. lo que devuelve la db (rows):         Record<string, any>[] → tras zod: { path, count }[]
           -> [{ path: "biblioteca/the-mom-test", count: 2 }]
        3. lo que recibe el cliente (counts):    { "path": count }  (LikesCountSchema)
           -> { "biblioteca/the-mom-test": 2, "biblioteca/la-sociedad-del-cansancio": 0 }

      por lo que este método tiene que hacer varias cosas dentro 
      para que todo este flujo se de:

        1. pasar la consulta de strings del cliente a la db a través de una query
        2. validar la respuesta de la db con zod: comprobar que cada fila es 
        { path: string; count: number }, pasando de any a tipos reales. 
        todavía no es lo que ve el cliente.
        3. crear un objeto "ficticio" con los paths normalizados y desduplicados y
        con un count cada uno en 0 para después cambiarlo si está el path
        4. sobreescribir este count en 0 ficticio por el real que me devuelve la db.
        si el path no existe, el count se mantiene en 0 (no hay filas con ese path)
		*/

		/*
      PUNTO 1: pasamos la consulta dot.paths a la db

      esta query tiene que tener un ANY(paths) y no un IN(paths) porque en mi caso
      devolvería un array vacio [] porque neon manda el array entero como un único valor
      y ese IN ($1) compara cada path con ese valor COMPLETO por lo que es un bug 
      silencioso.

      es como si los paths no coincidieran con lo que hay y por ende, no existe y pasa de él
    */
		const rows = await sql`
      SELECT path, count(*)::int AS count FROM likes WHERE path = ANY(${dto.paths}) GROUP BY path
    `;

		/*
      PUNTO 2: validar las filas que devuelve la db

      sql devuelve Record<string, any>[]: ts no sabe qué columnas hay. con zod
      compruebo que cada fila es { path: string, count: number }. si alguna no
      cuadra, parse lanza error aquí mismo (frontera: lo que viene de fuera se
      valida nada más entrar).

      ojo: zod NO cambia la forma, solo la comprueba. likeRows sigue siendo un
      array de filas [{ path, count }], todavía no es lo que recibe el cliente.

      este schema es local (infraestructura) porque describe una fila de postgres,
      no lo que promete el contrato (eso es LikesCountSchema, en domain).

      parse(rows) y no parse(rows[0]): aquí espero TODAS las filas, no una.
    */
		const likeRows = z
			.array(
				z.object({
					path: z.string(),
					count: z.number(),
				}),
			)
			.parse(rows);

		/*
      PUNTO 3: crear la salida con TODOS los paths con count en 0

      counts es LikesCountSchema (el importado de domain): { "path": count }.
      recorro dto.paths (lo que pidió el cliente) y pongo cada uno a 0 a través de 
      un bucle for-of (este itera cada uno de los componentes del dto.paths y añade
      nombre_del_path: 0) dando como resultado un objeto con (key-value)s

      { "biblioteca/the-mom-test": 0, "biblioteca/la-sociedad-del-cansancio": 0, ... }
    */
		const counts: LikesCountSchema = {};
		for (const path of dto.paths) {
			// le doy el nombre del path al path (esto crea la "key") y le doy como valor = 0
			counts[path] = 0;
		}

		/*
      PUNTO 4: recorro likeRows (las filas ya validadas por zod) y piso el 0 de cada path que 
      sí tiene likes. los que la db no devolvió se quedan en 0. el orden importa: si los 
      0 fueran después, pisarían los counts reales.
    */
		for (const { path, count } of likeRows) {
			counts[path] = count;
		}

		// devuelvo el tipo de dato que espera el cliente, que es el conjunto de (path-value)s
		return counts;
	}
	async countBySection(dto: LikesBySectionDTO): Promise<LikesCountSchema> {
		/*
      este método devuelve un objeto {path,:count} con la cantidad de filas que haya 
      dependiendo del tipo de esa sección que se el esté pidiendo
    */
		const sectionToFilter = `${dto.section}` + `/%`;
		const rawPaths =
			await sql`SELECT path, count(*)::int AS count FROM likes WHERE path LIKE ${sectionToFilter} GROUP BY path`;

		/*
      lo que me devuelve la db es un Record<string, any>[] por lo que tengo que
      "transformarlo" al lenguaje que mi cliete entiende, un redord de {path:count}
    */

		const paths = z
			.array(
				z.object({
					path: z.string(),
					count: z.number(),
				}),
			)
			.parse(rawPaths);

		/*
      ahora tengo que crear la contante donde voy a introducir uno por uno
      cada uno de los paths que tengo ya normalizados en un objeto
    */
		const contents: LikesCountSchema = {};

		for (const { path, count } of paths) {
			contents[path] = count; // -> inserto [key=path]: value=count en el objeto que voy a devolver
		}

		return contents;
	}

	async addLike(dto: ContentLikeDTO): Promise<AddLikeSchema> {
		/*
      este métido inserta una fila en la dd que tiene los datos del cliente (dto)
      visitor_id y path. el likedAt se crea de manera automática en la db

      el visitorId se tiene que crear desde el backend y tiene que ser de tipo UUID
      mientras que el path está validado por el LikeSchema
    */
		const { path, visitorId } = dto;

		/*
      necesito validar que hay un visitorId -> !== null. porque a la db nunca debe
      de llegar un null como dato. si es !== null significa que ya hay una cookie para
      ese usuario, por lo que puede hacer la query.

      en el caso de no haber, es el backend, antes de lanzar la query el que la crea
      por tanto, siempre debería ser !==null el visitorId a no ser que de un error al 
      crearlo (excepción) o yo como programador al capturarlo. en ambos es un error 500

      en caso de que ese path ya tenga el visitorId (ya halla dado like) mi salvaguarda
      es el "ON CONFLICT DO NOTHING" que devuelve un 200 (y es en el remuve cuando hago
      lo contrario. cuando halla un visitor_id, lo elimino y sigo devolviendo un 200)
    */

		if (visitorId === null) {
			throw CustomError.internal("visitor_id must be a valid string");
		}
		/*
      la query inserta la fila con path y uuid y devuelve 1 como sinónimo de que fue
      exitosa y por ende true. en caso de no haberla insertado, devolverá []. que podrás
      coger con JS y hacer un created = rows.length > 0 ? true : false

      es decir, la db no da false, da nada. solo devuelve en caso de true
    */
		const query = await sql`
      INSERT INTO likes ( path, visitor_id)
        VALUES 
          ( 
            ${path},
            ${visitorId}
          ) 
        ON CONFLICT DO NOTHING RETURNING 1`;
		/*
      ahora tengo que comparar lo que me devuelve el query. siempre va a devolver
      un array [] pero si ha sido exitoso devolverá algo dentro, algo como [{algo}:1]
      pero si no, será un [] vacio.

      sabiendo esto, el éxito será si la query.length > 0, es decir, se habrá creado 
      el registro (añadida la row con ese id)
    */
		const created = query.length > 0; // true si se crea

		/*
      habiendo añaddido este nuevo registro, lo que tengo que ahcer para que se refleje
      en el cliente, es volver a pedir la cantidad de likes que tiene ese nuevo path
    */
		const countNewRows = await sql`
    SELECT count(*)::int AS count FROM likes WHERE path = ${path}`;

		/*
      teniendo la cantidad nueva de rows, y sabiendo que la db me devuelve un 
      arreglo de Record<string, any>[], tengo que hacer el parse de esto para
      devolver aquello que el cliente está esperando de este método:
      {count: number, liked: boolean, created: boolean,}

      por lo que de esta countNewRows tengo que sacar el count como en getStatus
    */
		const { count } = likeStatusSchema
			.pick({ count: true })
			.parse(countNewRows[0]);

		// devuelvo el objeto que el método espera devolevr
		return addLikeSchema.parse({ count, liked: true, created });
	}

	async removeLike(dto: ContentLikeDTO): Promise<LikeStatusSchema> {
		// este método es similar al addLike, tengo que hacer lo mismo

		const { path, visitorId } = dto;

		if (visitorId !== null) {
			// no hace falta hacer un const query = await sql`...` porque no vamos a querer capturar su return
			// solo queremos que se haga para devolver después el count
			await sql`
        DELETE FROM likes
          WHERE 
            path = ${path} AND 
            visitor_id = ${visitorId}`;
		}
		//! esto ⬇️ no sirve porque SIEMPRE es false
		// si se ha borrado, debería retornar un [].length > 0
		// const deleted = query.length > 0;

		/*
    devuelvo la nueva cantidad de likes que hay.

    no se puede hacer una única consulta de DELETE y SELECT a la db por culpa del snapshot
    de postgres, todas las partes de un WITH ven la misma foto de la tabla, la de antes de empezar.
    El SELECT no ve lo que borró el DELETE.
    https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-MODIFYING
      
    la solucióna para estas 2 consultas la aporta Neon con .transaction()
    https://neon.com/docs/serverless/serverless-driver#issue-multiple-queries-with-the-transaction-function
  */

		const newCountRows = await sql`
    SELECT count(*)::int AS count FROM likes WHERE path = ${path}`;

		// hacemos la traducción a algo que entienda el cliente
		const { count } = likeStatusSchema
			.pick({ count: true })
			.parse(newCountRows[0]); // el. [0] es imprescindible

		// retornamos el schema que espera ver el cliente
		//! OJO: el liked en removeLike, SIEMPRE es false porque si no tiene uuid es false y si lo borra tb
		return { count, liked: false };
	}
}
