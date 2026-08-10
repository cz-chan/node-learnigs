import { buildMakePerson } from "../../../02-bases/src/js-fundations/05-factory.js";

describe("test for 05-factory", () => {
	/**
	 * creo 2 funciones ficticias que hacer lo mismo que las getUUID y la getAge para el test 1 y
	 * hacer como qeu recibe dichas funciones como argumentos y que dicha buildMakePerson sea de
	 * tipo function
	 */
	const date: string = "1997-28-06";
	const getUUID = () => 1234;
	let getAge: (date: string) => number = () => 8;

	it("should return a function", () => {
		const makePerson = buildMakePerson({ getUUID, getAge });
		expect(typeof makePerson).toBe("function");
	});

	it("makePerson should be return a person", () => {
		const makePerson = buildMakePerson({ getUUID, getAge });
		const fakePerson = {
			name: "chema",
			birthdate: "1997-06-28",
		};

		const buildPerson = makePerson(fakePerson);

		expect(buildPerson).toEqual({
			name: fakePerson.name,
			id: 1234,
			birthdate: fakePerson.birthdate,
			age: getAge(fakePerson.birthdate),
		});
	});
});
