import { CustomError } from "../domain/errors/CustomError.ts";

/*
  esta función sirve para el manejo de todos los posibles errores y posterior 
  envío de la Response de dicho error con el mensaje específico y el cache en
  no-store para cumplir el principio DRY

  este lo he creado para usarlo en las peticiones a la db que deberían 
  siempre estar entre un try/catch y al usar astro, necesito tener una forma
  de manejar los errores y no dejar a astro hacerlo ya que me saltaría la pantalla
  del 500.astro mía o la que trae astro por defecto
*/

export function handleError(error: unknown): Response {
	if (error instanceof CustomError)
		return Response.json(
			{ error: error.message },
			{ status: error.statusCode, headers: { "Cache-Control": "no-store" } },
		);

	// este .error es el que yo, como admin, vería en mi logger o vercel y que me puede
	// dar pistas de qué ha fallado. mientras que el usuario SOLO ve el 'internal server error'
	// o el mensaje que le he puesto en el error.message
	console.error(error);

	return Response.json(
		{ error: "Internal server error" },
		{ status: 500, headers: { "Cache-Control": "no-store" } },
	);
}
