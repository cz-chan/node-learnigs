/*
  necesito este archivo pro como Astro crea y enruta las páginas.
  mientras que el [...path].ts es para contenidos concretos de manera dinámica
  (es lo que hay en content/), todo lo que hay en index.ts resuelve otro caso de uso.

  en mi caso, este último caso de uso es trabajar con muchos contenidos a la vez
  pero con una petición GET ya que en dl docs.md digo que sólo se puede dar like
  a un contenido si estás en el contenido mismo, no en la previsualización del
  contenido (es donde estarían las páginas como /biblioteca o /notas que contienen
  todas las colecciones que resuelven en /biblioteca/the-mom-test)

  en este además, no hay que recibir cookies ya que en este punto no se le muestra
  al lector si dio o no likes, solo se muestra un corazón en rojo (como si le hubiera dado)
  y la cantidad de likes que hay. Y solo cuando entra al contenido específico [...path],
  se habilita el botón para dar like (aparece el corazón sin relleno si no le ha dado like
  y relleno si sí le ha dado.)

  en la home y en las main pages, el corazón actua como un svg pero en las páginas
  actua como un botón

*/

import type { APIRoute } from "astro";

import { likesDatasource } from "../../../likes/index.ts";
import { LikesByPathsDTO } from "../../../likes/domain/dtos/likes-by-paths.dto.ts";
import { LikesBySectionDTO } from "../../../likes/domain/dtos/likes-by-section.dto.ts";
import { handleError } from "../../../likes/presentation/handle-error.ts";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
	const section = url.searchParams.get("section");
	const paths = url.searchParams.get("paths");

	/*
    hay 3 casos que no se pueden dar: 
      - que venga ambos, tanto section como path: se puede dar de manera artificial, si 
      alquien pone a mano (o un bot) tanto ?paths=xxx&section=yyy ya que en a nivel
      de contenido nadie puede estar en la home y en una sección main a la vez
      
      - que no venga ninguna: lo tomo como error porque un usuario puede estar en 3
      sitios distintos: home, main section o contenido. Si no se encuentra en ninguna
      de esas rutas, significa que está haciendo alguna petición extraña por lo que es
      un error 

      - que venga algo distinto a paths y section: si alguien quiere introducir una
      query que no está permitida también debería saltar un error
  */

	// este key().next().value es equivalente a [...url.searchParams.keys()][0]: saca
	// la primera posición que viene en los params que es la que yo quiero
	const key = url.searchParams.keys().next().value;

	// esta condición sobra proque ya estoy haciendo en la siguiente -> url.searchParams.size !== 1
	// if (section !== null && paths !== null) {
	// 	return Response.json(
	// 		{ error: "exactly one query param required: paths or section" },
	// 		{ status: 400, headers: { "Cache-Control": "no-store" } },
	// 	);
	// }

	if (url.searchParams.size !== 1 || (key !== "paths" && key !== "section")) {
		return Response.json(
			{
				error: "exactly one query param required",
			},
			{ status: 400, headers: { "Cache-Control": "no-store" } },
		);
	}

	// ==== query para ?paths=
	if (paths !== null) {
		const [error, dto] = LikesByPathsDTO.create({ paths });

		if (!dto)
			return Response.json(
				{ error: error.message },
				{ status: error.statusCode, headers: { "Cache-Control": "no-store" } },
			);

		// necesito envolver el .countByPaths en un try/catch por si acaso falla con el
		// componente de handle-error para manejar el mensaje y los errores que ve el usuario
		try {
			const result = await likesDatasource.countByPaths(dto);

			return Response.json(result, {
				status: 200,
				headers: { "Cache-Control": "no-store" },
			});
		} catch (error) {
			return handleError(error);
		}
	}

	// ===== query para ?section=
	const [error, dto] = LikesBySectionDTO.create({ section });

	if (!dto)
		return Response.json(
			{ error: error.message },
			{ headers: { "Cache-Control": "no-store" }, status: error.statusCode },
		);

	// necesito envolver el .countBySection en un try/catch por si acaso falla con el
	// componente de handle-error para manejar el mensaje y los errores que ve el usuario
	try {
		const result = await likesDatasource.countBySection(dto);

		return Response.json(result, {
			status: 200,
			headers: { "Cache-Control": "no-store" },
		});
	} catch (error) {
		return handleError(error);
	}
};
