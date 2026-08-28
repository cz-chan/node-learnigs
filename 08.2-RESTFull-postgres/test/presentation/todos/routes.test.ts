import request from "supertest"; // supertes es para el testing en express
import { db } from "../../../src/prisma/db.ts";
import { testServer } from "../../test-server.ts";
import { Temporal } from "temporal-polyfill";

describe("routes.ts in presentation/todos", () => {
	/*
	 * setRoutes() y no start(): supertest levanta su propio servidor efímero a partir de la
	 * app, así que no necesito ocupar el puerto 3001 de verdad.
	 */
	beforeAll(() => {
		testServer.setRoutes();
	});

	/*
	 * El pool de postgres mantiene vivo el event loop -> sin esto jest avisa de
	 * "a worker process has failed to exit gracefully".
	 */
	afterAll(async () => {
		await db.close();
	});

	beforeEach(async () => {
		// funciona con where({}) proque le dice que no hay filtro, qeu los borra todos ->  DELETE FROM todo y
		// por este motivo se debe usar una db independiente, para ir borrando cosas sin problema alguno
		await db.orm.public.Todo.where({}).deleteAll();
	});

	const todo1 = { text: "hola mundo 1", completedAt: null };
	const todo2 = { text: "hola mundo 2", completedAt: null };

	it("should retun TODOs api/todos", async () => {
		await db.orm.public.Todo.createAll([todo1, todo2]);

		// para poder usar el testServer.app debo haber hecho el app public y readonly
		const { body } = await request(testServer.app)
			.get("/api/todos")
			.expect(200);

		expect(body).toBeInstanceOf(Array);

		// cada vez que guardo, se me crean 2 nuevos todos, para evitarlo tengo que hacer el deleteMany()
		// para que siempre se envien 2
		expect(body.length).toBe(2);
		// console.log(response.body);
		expect(body[0].text).toBe("hola mundo 1");
		// expect(body[0].id).toBe(1); // no se puede pq si has grabado alguno, el id es incremental aunque los hayas borrado
		expect(body[0].completedAt).toBeUndefined(); // porque no se lo estás pasando
	});

	it("should return a TODO api/todo:id", async () => {
		const customTodo = {
			id: 1,
			text: "hola mundo con id = 1",
		};

		await db.orm.public.Todo.create(customTodo);
		const response = await request(testServer.app)
			.get(`/api/todos/${customTodo.id}`) // no es ":id" sino 1 porque solo tengo el id 1, si pongo id: 2, tendría todo con 2
			.expect(200);

		expect(response.body).toEqual({ id: 1, text: "hola mundo con id = 1" });
	});

	it("should return a 404 not found in api/todos/:id", async () => {
		const thisIDShouldNotExist = 999;
		const response = await request(testServer.app)
			.get(`/api/todos/${thisIDShouldNotExist}`) // no es ":id" sino 1 porque solo tengo el id 1, si pongo id: 2, tendría todo con 2
			.expect(404);
		const { body } = response;

		expect(body).toEqual({
			error: expect.stringContaining(String(thisIDShouldNotExist)), // est aforma es menos volatil ya que aunque cambie el string, mientras se le pase lo que el usuario ha puesto, está bien
			// error: `todo with id ${thisIDShouldNotExist} not found`,
			// o con regex id + not found:
			// error: expect.stringMatching(
			// 	new RegExp(`${thisIDShouldNotExist}.*not found`, "i"),
			// ),
		});
	});

	it("should return a new Todo api/todos", async () => {
		const response = await request(testServer.app)
			.post("/api/todos")
			.send(todo1)
			.expect(201); // cuando algo se crea por lo general es un 201

		const { body } = response;

		expect(body).toEqual({
			id: expect.any(Number),
			text: todo1.text,
			completedAt: undefined,
		});
	});

	it("should return an error if text is not present api/todos", async () => {
		const response = await request(testServer.app)
			.post("/api/todos")
			.send({})
			.expect(400);

		const { body } = response;

		expect(body).toEqual({ error: expect.any(String) });
	});

	it("should return an error if text is empty api/todos", async () => {
		const response = await request(testServer.app)
			.post("/api/todos")
			.send({ text: "" })
			.expect(400);

		const { body } = response;

		expect(body).toEqual({ error: expect.any(String) });
	});

	it("should return an updated todo api/todos:id", async () => {
		const firstTodo = await db.orm.public.Todo.create(todo1);
		const newText = "text UPDATED";

		const response = await request(testServer.app)
			.put(`/api/todos/${firstTodo.id}`)
			.send({ text: newText })
			.expect(200);

		const { body } = response;
		// console.log(body);

		expect(body).toEqual({
			id: expect.any(Number),
			text: newText,
		});
	});

	it("should return 400 if text TODO is modifying with invalid text", async () => {
		const firstTodo = await db.orm.public.Todo.create(todo1);
		const badText = "";

		const response = await request(testServer.app)
			.put(`/api/todos/${firstTodo.id}`)
			.send({ text: badText })
			.expect(400);

		const { body } = response;

		expect(body).toEqual({
			error: `todo with id ${firstTodo.id} was not possible to update it`,
		});
	});

	it("should return 404 if user update any todo with an ID that does not exist ", async () => {
		const firstTodo = await db.orm.public.Todo.create(todo1);
		const newDate = "2026-09-23";

		const response = await request(testServer.app)
			.put(`/api/todos/${firstTodo.id}`)
			.send({ completedAt: newDate })
			.expect(200);

		const { body } = response;

		expect(body).toEqual({
			completedAt: Temporal.PlainDateTime.from(newDate).toJSON(),
			// devuelve el ISO string (toString() sin opciones) → "2026-09-23T00:00:00"
			// completedAt: "2026-09-23T00:00:00", // esta es en duro porque es la mismo que newDate
			id: expect.any(Number),
			text: todo1.text,
		});
	});

	it("should return an updated TODO only the date", async () => {
		const goodText = "hola mundo";
		const badID = 999;

		const response = await request(testServer.app)
			.put(`/api/todos/${badID}`)
			.send({ text: goodText })
			.expect(404);

		const { body } = response;

		expect(body).toEqual({
			error: `todo with id ${badID} not found`,
		});
	});

	it("should delete a TODO api/todo/:id", async () => {
		// para borrarlo primero debe de existir
		const firstTodo = await db.orm.public.Todo.create(todo1);

		const { body } = await request(testServer.app)
			.delete(`/api/todos/${firstTodo.id}`)
			.expect(200);
		expect(body).toEqual({ id: expect.any(Number), text: firstTodo.text });
	});

	it("should delete 404 if todo do not exist api/todo/:id", async () => {
		// para borrarlo primero debe de existir
		const firstTodo = await db.orm.public.Todo.create(todo1);
		const badID = 999;

		const { body } = await request(testServer.app)
			.delete(`/api/todos/${badID}`)
			.expect(404);
		expect(body).toEqual({ error: `todo with id ${badID} not found` });
	});
});
