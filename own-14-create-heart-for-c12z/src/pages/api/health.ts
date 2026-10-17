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
	// ======= query para ?section=
	const section = url.searchParams.get("section");
	if (section !== null) {
		const [error, dto] = LikesBySectionDTO.create({ section });
		//! OJO: SI EL DTO PIDE SENTION (en singular), NO PUEDO PASAR SECTIONS (en plural)
		//! aunque sea el mismo dato (string)
		if (!dto) return Response.json({ error }, { status: 400 });
		return Response.json(await likesDatasource.countBySection(dto));
	}

	// ======= query para ?paths=
	const paths = url.searchParams.get("paths");
	if (paths !== null) {
		const [error, dto] = LikesByPathsDTO.create({ paths });
		if (!dto) return Response.json({ error }, { status: 400 });
		return Response.json(await likesDatasource.countByPaths(dto));
	}

	// ======= query para ?path=
	// 1. leer los params (si no vienen → null)
	const path = url.searchParams.get("path");
	const visitorId = url.searchParams.get("visitor");

	// 2. validar con el DTO, igual que hará el endpoint real
	const [error, dto] = ContentLikeDTO.create({ path, visitorId });
	if (!dto) return Response.json({ error }, { status: 400 });

	// 3. llamar al contrato (no a Neon ni a sql)
	const status = await likesDatasource.getStatus(dto);

	return Response.json(status, { headers: { "Cache-Control": "no-store" } });
};
