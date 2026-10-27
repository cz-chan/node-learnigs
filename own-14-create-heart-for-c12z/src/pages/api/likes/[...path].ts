import type { APIRoute } from "astro";
import { ContentLikeDTO } from "../../../likes/domain/dtos/content-like.dto.ts";
import { likesDatasource } from "../../../likes/index.ts";
import { COOKIE_AGE, COOKIE_NAME } from "../../../config/cookies.ts";
import { handleError } from "../../../likes/presentation/handle-error.ts";

export const prerender = false;

// https://docs.astro.build/en/guides/endpoints/
export const GET: APIRoute = async ({ params, cookies }) => {
	/*
    el context que astro pasa al handler trae varias cosas; saco solo las que uso:

    GET /api/likes/biblioteca/the-mom-test?visitor=aaaa-...
                  └────  params.path ────┘└─ url.searchParams.get("visitor")
		
		! los url.searchParams SOLO era para practica y entender cómo funcionan las 
		! queries y las cookies. una cookie nunca viene en un quey param, siempre en cookies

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
	// const visitorId = url.searchParams.get(COOKIE_NAME.visitor);
	const visitorId = cookies.get(COOKIE_NAME.visitor)?.value;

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

	// aquí esto no porque es un GET y no un PUT. el get no crea nada.
	// cookies.set(COOKIE_NAME.visitor, visitorId, {
	// 	path: "/api/likes", // no pongo /api y ya por la regla de mínimo privilegio
	// 	maxAge: COOKIE_AGE.sixMonths,
	// 	sameSite: "lax",
	// 	httpOnly: true,
	// 	secure: true,
	// });

	// necesito envolver el .getStatus en un try/catch por si acaso falla con el
	// componente de handle-error para manejar el mensaje y los errores que ve el usuario
	try {
		const status = await likesDatasource.getStatus(dto);

		return Response.json(status, { headers: { "Cache-Control": "no-store" } });
	} catch (error) {
		return handleError(error);
	}
};

export const PUT: APIRoute = async ({ params, cookies }) => {
	const path = params.path;

	/*
    de esta forma estoy obteniendo la cookie a través de la url, es decir, estoy esperando
    que la url venga algo como c12z.io/biblioteca/the-mom-test?visitor=abc...
    cosa que no es una cookie sino un query param. las cookies se cogen en astro
    desde cookies.get(...)?value
  
    let visitorId = url.searchParams.get("visitor");
  */
	let visitorId = cookies.get(COOKIE_NAME.visitor)?.value;

	const [err, dto] = ContentLikeDTO.create({
		path,
		visitorId,
	});

	if (!dto)
		return Response.json(
			{ error: err.message },
			{ headers: { "Cache-Control": "no-store" }, status: err.statusCode },
		);

	/*
    en contra de como pensaba, tengo que pasarle primero al dto el visitorId para que
    sea este el que compruebe si es o no válido. Un dto es el que comprueba los datos
    que llegan.

    si el visitorId es string pero no cuadra con un uuid, gracias a zod
    visitorId: z.uuid({ error: "the id must be a uuid" }).nullable().catch(null),
    lo transforma en algo null por lo que, aquello que hay dentro del dto, si no es un
    buena visitorId, pasa a ser null y por ende, al hacer el put se convierte a un buen
    uuid

    esto no lo hacía en el health y al hacerlo al reves, el uuid que sacaba el dto si 
    no era válido, era null y como ya había hecho el crypto.randomUUID(), nunca iba a pasar 
    a ser uno bueno a no ser que le diera como mínimo 2 veces:
      1a vez: mal visitorId -> null
      2a vez: null -> uuid
  */
	let likeDto = dto;

	if (dto.visitorId === null) {
		visitorId = crypto.randomUUID();

		/*
      necesito crear dentro del if un nuevo dto pero ahora validado y correcto
      porque en el caso de no ser válido, como las propiedades del dto son 
      readonly, no tengo forma de modificarlo por lo que tengo que crear una
      let que guarde el dato del dto primero y solo si es mal dto (visitorId inválido o null)
      entrará a este if y. guardaré el nuevo valor VÁLIDO del newDto en el let
      y será este let el que pase al return y así no duplicar contenido
    */
		const [error, newDto] = ContentLikeDTO.create({
			path: dto.path,
			visitorId,
		});

		if (!newDto)
			return Response.json(
				{ error: error.message },
				{ headers: { "Cache-Control": "no-store" }, status: error.statusCode },
			);
		likeDto = newDto;

		// creo la cookie en este punto porque es cuando estoy seguro de que el visitorId
		// existe. en caso de no entrar a este bucle es que ya existe ese cookie por lo que
		// no es necesario volver a hacerlo
		cookies.set(COOKIE_NAME.visitor, visitorId, {
			path: "/api/likes", // no pongo /api y ya por la regla de mínimo privilegio
			maxAge: COOKIE_AGE.sixMonths,
			sameSite: "lax",
			httpOnly: true,
			secure: true,
		});

		// de esta forma duplico el response
		// const newResult = await likesDatasource.addLike(newDto);
		// return Response.json(newResult, {
		// 	status: newResult.created ? 201 : 200,
		// 	headers: { "Cache-Control": "no-store" },
		// });
	}

	// agrego el like
	// necesito envolver el .addLike en un try/catch por si acaso falla con el
	// componente de handle-error para manejar el mensaje y los errores que ve el usuario
	try {
		const result = await likesDatasource.addLike(likeDto);

		// con esto veo la cookie que envio. aunque ponga visitor=hola, la cookie se crea bien
		// const mycookie = cookies.get("visitor");
		// console.log({ result, mycookie });

		// devuelvo el like y status: 200 si uya estaba (no hace nada), 201 si lo ha añadido nuevo
		return Response.json(result, {
			status: result.created ? 201 : 200,
			headers: { "Cache-Control": "no-store" },
		});
	} catch (error) {
		return handleError(error);
	}
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
	const path = params.path;
	const visitorId = cookies.get(COOKIE_NAME.visitor)?.value;

	const [err, dto] = ContentLikeDTO.create({
		path,
		visitorId,
	});

	if (!dto)
		return Response.json(
			{ error: err.message },
			{ status: err.statusCode, headers: { "Cache-Control": "no-store" } },
		);

	// necesito envolver el .removeLike en un try/catch por si acaso falla con el
	// componente de handle-error para manejar el mensaje y los errores que ve el usuario
	try {
		const result = await likesDatasource.removeLike(dto);

		return Response.json(result, {
			status: 200,
			headers: { "Cache-Control": "no-store" },
		});
	} catch (error) {
		return handleError(error);
	}
};
