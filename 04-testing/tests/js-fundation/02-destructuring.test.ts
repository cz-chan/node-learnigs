import {
	characters,
	superman,
} from "../../../02-bases/src/js-fundations/02-destructuring.js";

describe("test for 02-destructuring file", () => {
	it("characters should be an array of strings", () => {
		expect(Array.isArray(characters)).toBe(true);
		expect(characters.length).toBeGreaterThan(0);
		characters.forEach((c) => expect(typeof c).toBe("string"));
	});

	it("characters contains flash", () => {
		// como es keysensitive, necesito una manera de pasarlo a toLowerCase
		// y .map me devuelve el arr habiéndole aplicado la función que quiero
		// el forEach lo aplicaría pero de esta forma no funcionaría
		expect(characters.map((c) => c.toLowerCase())).toContain("flash");

		// el forEach aquí no se podría, para hacerlo con un nombre concretro sería
		// saber si algo del array es igual a algo esperado con .some:
		expect(characters.some((c) => c.toLowerCase() === "flash"));
	});

	it("should be return superman", () => {
		expect(superman.toLowerCase()).toEqual("superman");
	});
});
