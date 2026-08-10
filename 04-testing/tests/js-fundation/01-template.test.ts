import { emailTemplate } from "../../../02-bases/src/js-fundations/01-template.js";
/**
 * para este caso, los test al estar haciendolo en el 02-bases, estoy usando commonJS y no modules
 * por lo que los archivos, para poder traerlos TODOS deben estar exportados con `module.exports` cosa
 * que el 01-template no estaba haciendo
 */

describe("Test for 01-template: emailTemplete", () => {
	test("emailTemplate should be contain a greeting", () => {
		expect(emailTemplate).toContain("Hi, {{name}}");
	});

	/*
	// este test debería fallar porque no tiene incorporado el orderId (tb se le pueden pasar Regex)
	test("emailTemplate should be contain {{orderId}} in that format", () => {
		// expect(emailTemplate).toContain(/{{name}}/); // tb se le pueden pasar 2 expects a la vez
		expect(emailTemplate).toContain(/{{orderId}}/);
	});
	*/
});
