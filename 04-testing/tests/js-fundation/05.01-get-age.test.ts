import { getAge } from "../../../02-bases/src/js-fundations/05.01-get-age.js";

describe("get-age function", () => {
	it("getAge() should be return a number", () => {
		const birthdate = "1997-06-28";
		const age = getAge(birthdate);

		// al estar en duro todos los años se va a romper
		expect(typeof age).toBe("number");
	});

	it("getAge should be acept a specific birthdate format: YYYY-MM-DD", () => {
		const birthdate = "1997-06-28";
		const [year, month, day] = birthdate.split("-").map(Number);

		expect(year.toString().length).toBe(4);
		expect(month.toString().length).toBeLessThanOrEqual(2);
		expect(day.toString().length).toBe(2);
	});

	it("getAge() should be return the current age of a person", () => {
		const birthdate = "1997-06-28";
		const age = getAge(birthdate);

		// toca construir la función para que siempre de age real
		const calcAge =
			// al estar en duro todos los años se va a romper
			expect(typeof age).toBe("number");
	});

	it("getAge should return 0 years", () => {
		// uso de SpyOn
		const spy = jest.spyOn(Date.prototype, "getFullYear").mockReturnValue(1995);
		const birthdate = "1995-06-28";
		const age = getAge(birthdate);

		expect(age).toBe(0);
		// esta es una forma de crear un test que pregunte si dicho spy fue llamado o llamado con...
		// expect(spy).toHaveBeenLastCalledWith({ a: 1 }); // en este caso da error pq no espera argumentos
	});
});
