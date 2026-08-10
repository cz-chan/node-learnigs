import { getPokemonByIDForm4 } from "../../../02-bases/src/js-fundations/06-promises.js";

// voy a usar el 4 porque es el que tiene implementado el async
describe("test in 06-promises", () => {
	it("getPokemonByIDForm4 should return a pokemon", async () => {
		const pkmID: number = 151;
		const pokemonName = await getPokemonByIDForm4(pkmID);

		expect(pokemonName).toBe("mew");
	});

	it("should return an error if pokemon does not exist", async () => {
		const unspectedID: number = 987654;
		// const pokemonName = await getPokemonByIDForm4(unspectedID);

		/* 
    como no tenemos implementado en la función de getPokemonByIDForm4 una forma de saber cuando
    algo está fallando, necesitamos crear dicho elemento.
    Ya sea que devuelva undefined o que de un error custom "El pokemon con el id ${id} no existe."
    
    como son funiones async y pueden no devolver algo, se pueden usar trycatch dentro para coger
    los errores
    */

		try {
			await getPokemonByIDForm4(unspectedID);
			expect(true).toBeFalsy(); // lo coloco aquí dentro para saber que esto nunca va a pasar
		} catch (error) {
			// expect(error).toBe(`Pokemon with id ${unspectedID} does not exist.`);
			/* 
      la forma de arriba del error es sin colocar el throw new Error y sólo tener un throw 
      " throw ( `Pokemon with id ${ id } does not exist.` ) ".

      si colocara en la función a evaluar un 'throw new Error `Pokemon with id ${id} does not exist.`'
      estaría esperando algo como: (hay varias formas pero todas se basan en converti el mensaje a 
      un objeto Error)
      */
			expect(error).toEqual(
				new Error(`Pokemon with id ${unspectedID} does not exist.`),
			);
			// expect((error as Error).message).toBe(
			// 	`Pokemon with id ${unspectedID} does not exist.`,
			// );
			// await expect(getPokemonByIDForm4(unspectedID)).rejects.toThrow(
			// 	`Pokemon with id ${unspectedID} does not exist.`,
			// );
		}
	});
});
