import yargs from "yargs";
import { hideBin } from "yargs/helpers";

export const yarg = yargs(process.argv)
	.option("b", {
		/**
		 * la 'b' o cualquier cosa que pongas como option al inicio, serán las banderas que se puedan
		 * enviar a través de la CLI cuando se invoquen los comandos
		 */
		alias: "base",
		type: "number",
		demandOption: true, // esto la hace obligatoria
		describe: "Multiplication table base",
	})
	.option("l", {
		// esta option no es obligatoria
		alias: "limit",
		type: "number",
		default: 10, // si no la hace obligatoria podemos ponerle por defecto un valor
		describe: "Multiplication table limit",
	})
	.option("s", {
		alias: "show",
		type: "boolean",
		// si por defecto es false, cualquiera que sea la option, con el mero hecho de aparecer
		// el shortcute, en este caso sería el '-s' ya pasaría a estar en true y por ende, mostrarse.
		// Sino, no se muestra.
		demandOption: false,
		describe: "Show multiplication table",
	})
	.parseAsync();
