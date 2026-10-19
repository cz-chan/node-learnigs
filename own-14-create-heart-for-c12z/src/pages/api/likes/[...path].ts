import type { APIRoute } from "astro";
import { ContentLikeDTO } from "../../../likes/domain/dtos/content-like.dto";
import { likesDatasource } from "../../../likes";

export const prerender = false;

// https://docs.astro.build/en/guides/endpoints/
export const GET: APIRoute = async ({ url, params }) => {
	/*
    el context que astro pasa al handler trae varias cosas; saco solo las que uso:

    GET /api/likes/biblioteca/the-mom-test?visitor=aaaa-...
                  └────  params.path ────┘└─ url.searchParams.get("visitor")

    - params.path: el nombre "path" sale del archivo [...path].ts. los "..." cogen
      todos los segmentos (con barras), y astro ya lo da decodificado.
    - url: hoy solo para leer ?visitor= (banco de pruebas, como health.ts).
      en el paso 6 el visitor sale de la cookie → ({ params, cookies }) y url sobra.
    - url.pathname NO sirve para el path: lleva el prefijo /api/likes/ y sigue
      codificado (%C3%B1).

    este path lo necesito así porque como estoy usando astro, puedo saber
    en todo momento en qué path está el visitor a travñes de los parámetros
    de url que me da astro
*/
	const path = params.path;
	const visitorId = url.searchParams.get("visitor");

	// ====== query para la ruta que pide la petición
	// esta es la que sale por defecto
	const [err, dto] = ContentLikeDTO.create({ path, visitorId });
	if (!dto)
		return Response.json(
			{ error: err.message },
			{
				headers: { "Cache-Control": "no-store" },
				status: err.statusCode,
			},
		);

	const status = await likesDatasource.getStatus(dto);

	return Response.json(status, { headers: { "Cache-Control": "no-store" } });
};
