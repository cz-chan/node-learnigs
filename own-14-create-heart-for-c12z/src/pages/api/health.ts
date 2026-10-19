// import { sql } from "../../lib/db.ts";
// import { z } from "astro/zod";
import type { APIRoute } from "astro";
import { ContentLikeDTO } from "../../likes/domain/dtos/content-like.dto.ts";
import { likesDatasource } from "../../likes/index.ts";
import { LikesByPathsDTO } from "../../likes/domain/dtos/likes-by-paths.dto.ts";
import { LikesBySectionDTO } from "../../likes/domain/dtos/likes-by-section.dto.ts";

export const prerender = false;

/*
endpoint temporal para comprobar la conexión con neon (paso 3).

1. el problema: count llega como string

	const ownSQL = await sql`SELECT COUNT(*) FROM likes`;
	// log -> { ownSQL: [ { count: '4' } ] }   ← '4' con comillas: string

count(*) en postgres devuelve un bigint (int8: hasta 9.223.372.036.854.775.807) y js
solo aguanta exacto hasta 9.007.199.254.740.991 (Number.MAX_SAFE_INTEGER, un poco menos).
para no devolver números corruptos en silencio, el driver de neon te da los bigint
como string.

2. la solución en la query: `::int` y `AS count`

	const ownSQL = await sql`SELECT COUNT(*)::int AS count FROM likes`;
	// log -> { ownSQL: [ { count: 4 } ] }     ← 4 sin comillas: number

- `::int` lo transforma a integer (int4, hasta ~2.100 millones), que el driver sí
  devuelve como number. de sobra para contar likes.
- `AS count` le da nombre a la columna, y ese nombre es la propiedad del objeto en js.

3. cómo se lee el resultado

sql devuelve siempre un array de filas, aunque haya una sola.

	ownSQL = [ { count: 4 } ]
	           ↑ fila 0  ↑ columna "count"

por lo que para llegar al 4 necesitas la fila 0 (ownSQL[0]) y la columna count.

4. los tipos: la "triquiñuela" del `as` y por qué no basta

lo que devuelve neon es `Record<string, any>[]`: ts no sabe qué columnas hay, así que
`.count` es `any` (y una errata como `.cuont` tampoco daría error).

primera idea: decirle a ts qué devuelve con `as`:

	const ownSQL = (await sql`SELECT COUNT(*)::int AS count FROM likes`) as {
		count: number;
	}[];

pero `as` es una "promesa" que le hago a ts, no una comprobación: si la query
devolviera otra cosa, ts me creería igual.

5. `noUncheckedIndexedAccess`

al poner la flag en tsconfig (ahora viene incluida en astro/tsconfigs/strictest),
ts me dice que ownSQL[0] también puede ser undefined (puede no haber fila), por lo
que necesito un "?" al acceder al número:

	const count = ownSQL[0]?.count;

así ts me obliga a comprobarlo antes de usar cualquier elemento.
(ojo: la flag actúa sobre la fila, `ownSQL[0]` → `| undefined`; lo que sigue
siendo `any` es la propiedad `.count`).

6. zod: la comprobación de verdad

para mayor seguridad y tipado estricto uso zod para validar esta salida:

	const ValidOutput = z.object({ count: z.number() });
	const count = ValidOutput.parse(ownSQL[0]);

zod sí comprueba en ejecución: si la fila no existe o count no es un number,
`parse` lanza un error en lugar de seguir con datos malos. y el tipo del resultado
lo deduce zod, así que al usar zod la "promesa" `as { count: number }[]` ya no es
necesaria: zod es la única fuente del tipo.

ojo: parse espera la fila entera (un objeto). si le pusiera ".count"
(`ValidOutput.parse(ownSQL[0].count)`, un number) daría este error:

	[{
		"expected": "object",
		"code": "invalid_type",
		"path": [],
		"message": "Invalid input: expected object, received number"
	}]
*/
// const CountRow = z.object({ count: z.number() });

// export const GET: APIRoute = async () => {
// 	const rows = await sql`SELECT count(*)::int AS count FROM likes`;

// 	const { count } = CountRow.parse(rows[0]);

// 	return Response.json({ count }, { headers: { "Cache-Control": "no-store" } });
// };

export const GET: APIRoute = async ({ url }) => {
	// params que espero para poder ejecutar lso distintos método
	const path = url.searchParams.get("path");
	const visitorId = url.searchParams.get("visitor");
	const paths = url.searchParams.get("paths");
	const section = url.searchParams.get("section");

	// ======= query para ?section=
	if (section !== null) {
		const [error, dto] = LikesBySectionDTO.create({ section });
		//! OJO: SI EL DTO PIDE SENTION (en singular), NO PUEDO PASAR SECTIONS (en plural)
		//! aunque sea el mismo dato (string)
		if (!dto)
			return Response.json(
				{ error: error.message },
				{ status: error.statusCode },
			);
		return Response.json(await likesDatasource.countBySection(dto));
	}

	// ======= query para ?paths=
	if (paths !== null) {
		const [error, dto] = LikesByPathsDTO.create({ paths });
		if (!dto)
			return Response.json(
				{ error: error.message },
				{ status: error.statusCode },
			);
		return Response.json(await likesDatasource.countByPaths(dto));
	}

	// ======= query de prueba de addLike (no está bien porque es método GET no PUT)
	// ======= query para ?path=
	// 1. leer los params (si no vienen → null)
	// 2. validar con el DTO, igual que hará el endpoint real
	const [error, dto] = ContentLikeDTO.create({ path, visitorId });
	if (!dto)
		return Response.json(
			{ error: error.message },
			{ status: error.statusCode },
		);

	// 3. llamar al contrato (no a Neon ni a sql)
	const status = await likesDatasource.getStatus(dto);

	return Response.json(status, { headers: { "Cache-Control": "no-store" } });
};

export const PUT: APIRoute = async ({ url }) => {
	const path = url.searchParams.get("path");
	let visitorId = url.searchParams.get("visitor");

	// en este punto es donde se crea un uuid para el usuario solo si visitorId === null
	// sino sólo sería una petición GET
	// tanto quere para ?path= como para addLike, es el mismo dto pero la diferencia
	// es que en el futuro PUT tengo que hacer si visitorId === null -> visitorId = crypto.randomUUID()
	// para crear ese visitorId

	/*
		el PUT siempre se lanza muientras no haya un visitor_id. el path daría "igual" ya que
		el visitor podría haber dado like ya a un post y no a otro pero ese visitor SÍ estaría
		identificado para mi backend por lo que, si este visitor da like de nuevo a este contenido
		no debería devolver nada el PUT más allça de un status 200 (es el DELETE el que hace 
		ek trabaho si existe el liked en true y el visitor_id !== null)
		
		!formato anterior de respuesta de PUT. siempre devuelve un nuevoi uuid 
		if (visitorId === null) {
			const [error, dto] = ContentLikeDTO.create({
				path,
				visitorId: crypto.randomUUID(),
			});
			if (!dto) return Response.json({ error: error.message },
			{ status: error.statusCode },);
			return Response.json(await likesDatasource.addLike(dto), {
				headers: { "Cache-Control": "no-store" },
			});
		}
		return Response.json("");
	*/

	// si no hay un visitor_id, lo creok, o
	if (visitorId === null) visitorId = crypto.randomUUID();

	// paso el visitor y el path al propio dto para que lo cree
	const [error, dto] = ContentLikeDTO.create({
		path,
		visitorId,
	});

	if (!dto)
		return Response.json(
			{ error: error.message },
			{ status: error.statusCode },
		);

	// cojo la petición que devuelve el addLike: { count, liked: true, created }
	const result = await likesDatasource.addLike(dto);

	/*
		la respuesta que doy al cliente es { count, liked, created } que es lo que
		espera y el estatus que le envio a este dependerá del created.
		Si este devuelve true, es que se ha creado y devuelve 201 porque ha creado
		esa row pero si vuelve false, devuelve 200 porque ya estaba y la db no debe hacer nada
		( el endpoint si hace algo, mandar la petición pero es la db la que no reacciona)

		el created se modifica a 201 o 200 si "created = array.length > 0" del addLike
		da true o false. si true, 1 > 0, la db ha devuelto algo en la query RETURNING, un 1
		por lo que sí ha habido una modificación. si false, 0 > 0, no ha habido cambiso y la
		db, al tener "ON CONFLICT DO NOTHING", se hace la petición PUT pero no existe cambio
		por lo que devuelve un array vacio []. (de ahí el length = 0)
	*/
	return Response.json(result, {
		status: result.created ? 201 : 200,
		headers: { "Cache-Control": "no-store" },
	});
	/*
		el flujo sería algo como:
		[Postgres]  INSERT … ON CONFLICT DO NOTHING RETURNING 1
              ¿choca con la PK (path, visitor_id)?
                no → escribe la fila → devuelve 1 fila con el "1"
                sí → no escribe nada  → devuelve 0 filas
                    │
[driver Neon]   convierte esas filas en un array JS
                no choca → [ { "?column?": 1 } ]
                choca    → []
                    │
[addLike]       created = array.length > 0
                no choca → 1 > 0 → true
                choca    → 0 > 0 → false
                    │   return { count, liked: true, created }
                    ▼
[PUT]           status = created ? 201 : 200
                true  → 201
                false → 200
	*/
};

export const DELETE: APIRoute = async ({ url }) => {
	// DELETE al igual que PUT necesita el path y el visitor de la cookie
	const path = url.searchParams.get("path");
	const visitorId = url.searchParams.get("visitor");

	// esto no es necesario (ni tp estaría bien aquí) porqeu el método removeLike
	// ya hace la vallidación del null y aquí al no tener que crear un uuid
	// solo devuelve la cantidad de likes
	// if (visitorId === null) {
	// 	return Response.json({}, { status: 200 });
	// }

	const [error, dto] = ContentLikeDTO.create({
		path,
		visitorId,
	});

	if (!dto)
		return Response.json(
			{ error: error.message },
			{ status: error.statusCode },
		);

	const status = await likesDatasource.removeLike(dto);

	return Response.json(status, {
		status: 200,
		headers: { "Cache-Control": "no-store" },
	});
};
