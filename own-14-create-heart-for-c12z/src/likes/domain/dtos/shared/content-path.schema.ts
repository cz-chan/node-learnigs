import { z } from "astro/zod";
import { REGEX } from "../../../../config/regex.ts";

export const contentPathSchema = z
	// este path antes estaba junto al schema de likesSchema en content-like.dt.ts
	// pero al ser común para todos los dtos es más sencillo crearlo aislado
	.string({ error: "path is required" })
	/*
		aquí no hace falta decodeURIComponent: el valor ya llega decodificado.
		  - [...path].ts      → params.path         (lo decodifica astro)
		  - ?paths= / ?section= → searchParams.get  (lo decodifica URLSearchParams)
		decodificar otra vez sería hacerlo dos veces ("%2574" → "%74" → "t").

		lo que nadie hace es normalizar: la misma letra puede llegar compuesta (ñ)
		o descompuesta (n + ◌̃). se ven igual pero son strings distintos, así que
		se pasa todo a NFC (ñ compuesta), que es como la guardan el Set y la db.
	*/
	.transform((value) => value.normalize("NFC"))
	/*
		el regex va DESPUÉS del NFC porque solo conoce la ñ compuesta:
		  "n + ◌̃" ─regex─▶ ❌ 400 (path válido rechazado)
		  "n + ◌̃" ─NFC─▶ "ñ" ─regex─▶ ✅
		.regex() no existe después de un .transform (zod ya no sabe que sale un
		string), por eso el .pipe con un z.string() nuevo que recibe su salida.
	*/
	.pipe(z.string().regex(REGEX.contentPath, "invalid path format"));

// =======

// esta es la "antigua" forma de hacerlo. Elimino uno de los transforms ya que
// astro (el edge) lo hace por mi (esto prueba que hace falta para otros frameworks)
// pero no para astro

// export const contentPathSchema = z
// este path antes estaba junto al schema de likesSchema en content-like.dt.ts
// pero al ser común para todos los dtos es más sencillo crearlo aislado
// 	.string()
// 	.transform((value, context) => {
// 		/*
// 	1. decodificar: el navegador codifica en la URL lo que no es ASCII
// 	(ñ → %C3%B1). eso es lo normal, no un error.
// 	decodeURIComponent LANZA si la codificación está rota ("%E0%A4%A"):
// 	sin el try/catch esa excepción subiría y el endpoint daría un 500,
// 	cuando la culpa es del cliente.
// */
// 		try {
// 			return decodeURIComponent(value);
// 		} catch {
// no lanzo nada ni decido el código http: solo apunto un issue y
// safeParse devolverá success: false. el 400 se decide más adelante.
// 			context.issues.push({
// 				code: "custom",
// 				message: "invalid path format",
// 				input: value,
// 			});

// z.NEVER: "esto no produce valor". su tipo es never, así que no
// ensucia el tipo de salida; zod ya marcó el resultado como fallido.
// 			return z.NEVER;
// 		}
// 	})
// 	/*
// 				2. normalizar a NFC: la misma letra puede llegar compuesta (ñ) o
// 				descompuesta (n + ◌̃). se ven igual pero son strings distintos.
// 				va DESPUÉS de decodificar: con "%C3%B1" NFC solo ve letras ascii y no
// 				hace nada. normalize nunca lanza, por eso no necesita try/catch.
// 				cada .transform recibe lo que devolvió el anterior.
// 			*/
// 	.transform((value) => value.normalize("NFC"))
// después de transformar un posible error de url por los caracteres epsciales,
// validamos que el path sea de la forma que quiero (el regex me dice la forma)
// 	//! ojo: solo un string puede ser regex por eso transdormamos con un .pipe y dentro lo hacemos .string
// 	.pipe(z.string().regex(REGEX.contentPath, "invalid path format"));
