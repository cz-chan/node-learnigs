export interface PaginatedResponse<T> {
	page: number;
	limit: number;
	total: number;
	prev: string | null;
	next: string | null;
	data: T[];
	/**
	 * la data es un array del genérico (T) porque es la manera que tienes de
	 * poder reutilizar esta interfaz tantas veces como quieras.
	 *
	 * Lo qiue le dices a la interfaz es: esto es el contenido que necesito
	 * que devuelvas de la response pero la data no se qué tipo va a ser, solo
	 * sé que es un array y que solo cuando vayas a ser usada, te pasen el tipo
	 * de data que quieres devolver.
	 *
	 * Es una especie de "custom type" que solo se hace realidad cuando la usas,
	 * si no se usa, no vale nada. Es algo.
	 */
}
