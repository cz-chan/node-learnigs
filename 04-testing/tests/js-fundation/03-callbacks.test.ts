import {
	getUserByID,
	users,
} from "../../../02-bases/src/js-fundations/03-callbacks.js";

describe("test in 03-callbacks.js", () => {
	it("users should be an array of objects with id and name", () => {
		expect(Array.isArray(users)).toBe(true);
		expect(users.length).toBeGreaterThan(0);

		users.forEach((user: { id: number; name: string }) => {
			expect(typeof user.id).toBe("number");
			expect(typeof user.name).toBe("string");
		});
	});

	it("should return the user with the given id", () => {
		const id = 1;
		// jest.fn() crea un espía: guarda con qué argumentos se llamó
		// es la forma que tiene Jest de simular funciones. Con esto sabe Jest que es una función
		const callback = jest.fn();

		getUserByID(users, id, callback);

		// el callback debe recibir (null, user) cuando todo va bien
		expect(callback).toHaveBeenCalledWith(null, { id: 1, name: "John Doe" });
	});

	it("should call the callback only once when the user exists", () => {
		const callback = jest.fn();

		getUserByID(users, 2, callback);

		expect(callback).toHaveBeenCalledTimes(1);
	});

	it("should return an error message if the user does not exist", () => {
		const id = 10;
		const callback = jest.fn();

		getUserByID(users, id, callback);

		expect(callback).toHaveBeenCalledWith(`user not found with id ${id}`);
	});

	it("should not return a user if the id does not exist", () => {
		getUserByID(users, 10, (err: string, user: unknown) => {
			if (err) {
				expect(err).toBe("user not found with id 10");
				return;
			}
			expect(user).toBeUndefined();
		});
	});

	// done() le dice a jest "no termines el test hasta que yo lo llame".
	// Solo es necesario si el callback fuese asíncrono (setTimeout, fs, http...).
	// El try/catch es obligatorio: sin él, si un expect falla dentro del callback
	// la excepción se pierde y el test se queda colgado hasta el timeout (5s).
	it("should return the user with the given id (con done)", (done) => {
		getUserByID(users, 1, (err: string, user: unknown) => {
			try {
				expect(err).toBeNull();
				expect(user).toEqual({ id: 1, name: "John Doe" });
				done();
			} catch (error) {
				done(error);
			}
		});
	});

	it("should work with a custom array of users", () => {
		const arrUsers = [{ id: 9, name: "Juanjo" }];
		const callback = jest.fn();

		getUserByID(arrUsers, 9, callback);

		expect(callback).toHaveBeenCalledWith(null, { id: 9, name: "Juanjo" });
	});

	it("id = 1 should be return name: John Doe", () => {
		const tryIdOne = users[0];
		const callback = jest.fn();

		getUserByID(
			users,
			tryIdOne.id,
			(err: string, user: { id: number; name: string }) => {
				// expect(user).toBe({ id: 1, name: "John Doe" }); // da error porque
				// toBe no funciona para objetos
				expect(user).toEqual({ id: 1, name: "John Doe" });
				expect(err).toBeNull();

				// si quiero comparar solo el name, lo desestructuro del user QUE LLEGA
				// al callback (no de users[0], que es otra cosa)
				const { name } = user;

				expect(name).toBe("John Doe");
				// o directamente, sin desestructurar:
				expect(user.name).toBe(tryIdOne.name);
			},
		);
	});
});
