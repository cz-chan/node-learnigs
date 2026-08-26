// lugar donde controlas las peticiones, el CRUD

import type { Request, Response } from "express"; // deben ser de express
import { db } from "../../prisma/db.ts";

export class TodoController {
	//* DI (denpendency injection) por lo que no van a haber métodos estáticos
	constructor() {}

	public getTodos = async (req: Request, resp: Response) => {
		const todos = await db.orm.public.Todo.all();
		return resp.json(todos);
	};

	public getTodoById = async (req: Request, resp: Response) => {
		const raw = req.params.id;
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		// const todo = todos.find((todo) => todo.id === id);
		const todo = await db.orm.public.Todo.first({ id: id });

		return todo
			? resp.json(todo)
			: resp.status(404).json({ error: `TODO with id ${id} does not exist` });
	};

	public createTodo = async (req: Request, resp: Response) => {
		const body = req.body;
		const { text } = body;

		// la nueva versión de Prisma no importa Primsa sino db
		const todo = await db.orm.public.Todo.create({
			text: text,
		});

		if (!text)
			return resp.status(400).json({ error: "Text property is required" });

		// const newTodo = {
		// 	id: todos.length + 1, // esto es falla de seguridad porque pueden haber 2 personas insertando a la vez
		// 	completedAt: new Date(),
		// 	text: text,
		// };

		// todos.push(newTodo);

		resp.json(todo);
	};

	public updateTodo = async (req: Request, resp: Response) => {
		// la validación con el id es igual al get por lo que si es Copy/Paste, se tiene qeu abstraer
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		// OJO: req.body es `any` en Express, así que text y completedAt entran SIN tipar.
		// TS no me va a avisar de nada aquí; toda la validación la tengo que hacer yo.
		const { text, completedAt } = req.body;

		/*
		 * ¿Por qué construyo un objeto en vez de pasar los campos directos al update()?
		 *
		 * 1) update() recibe un Partial<Todo>: sólo mando las claves que quiero cambiar.
		 *    Si mandara `text` cuando el body no lo trae, machacaría el valor de la BD.
		 *
		 * 2) Tengo "exactOptionalPropertyTypes": true en el tsconfig. Con ese flag,
		 *    `{ text: undefined }` NO es lo mismo que omitir la clave: pasar undefined
		 *    explícito es error de tipos. Por eso las añado condicionalmente y no de una.
		 *
		 * Y el tipo va explícito porque si escribo `const data = {}` TS lo infiere como {}
		 * y luego no me deja añadirle propiedades.
		 */
		const data: {
			// -> esta forma de escribirlo es identica a escribir un type/interface y pasarla
			text?: string;
			completedAt?: Temporal.PlainDateTime | null;
		} = {}; // al ser un objeto vas rellenando tu el propio objeto "nuevo" con lo que tienes en el req.body

		/**
		 * la otra forma:
				type UpdateTodoData = {
					text?: string;
					completedAt?: Temporal.PlainDateTime | null;
				};
				const { data, completedAt }: UpdateTodoData = req.body;
		 */

		if (text !== undefined) data.text = text;

		/*
		 * completedAt NO es un Date. En contract.prisma está declarado como Timestamp?, y
		 * Prisma 8 mapea ese tipo al codec "pg/timestamp-temporal@1", cuyo input/output es
		 * Temporal.PlainDateTime (se puede ver en contract.d.ts). Prisma 8 abandonó Date
		 * para los tipos temporales: `timestamp` de Postgres es fecha-hora SIN zona, y un
		 * Date siempre es un instante UTC, así que le pegaría el huso de la máquina y
		 * cambiaría la hora según dónde corra el servidor. PlainDateTime no tiene zona,
		 * que es justo lo que guarda la columna.
		 *
		 * Si no quisiera usar Temporal como flag en Node, tendría que cambiar Timestamp?
		 * de prisma por TimestampString? para que me aceptara un String como válido y
		 * poder usar tanto String '2026/09/08' como new Date()
		 *
		 * Temporal es la API nueva del estándar (aún Stage 3): V8 ya la implementa pero
		 * Node no la expone todavía (haría falta --harmony-temporal, que --watch NO propaga
		 * al proceso hijo). Por eso el proyecto importa "temporal-polyfill/global" como
		 * primera línea de src/prisma/db.ts. No es sólo para esta línea: el propio driver
		 * de Prisma usa Temporal como global al DECODIFICAR la fila, así que sin él
		 * fallaría hasta un simple getTodos(). Detalle completo en prisma.md §5.2.
		 *
		 * Distingo tres casos, que no son lo mismo:
		 *   - la clave no viene  -> no toco el campo
		 *   - null o "null"      -> lo marco como pendiente otra vez
		 *   - un string ISO      -> lo convierto a PlainDateTime
		 */
		if (completedAt !== undefined) {
			if (completedAt === null || completedAt === "null") {
				data.completedAt = null;
			} else {
				try {
					// from() lanza RangeError si no parsea (no devuelve null como new Date()),
					// así que sin try/catch un body malo tumbaría la petición con un 500.
					// Ojo: NO admite el sufijo "Z" (eso es un instante, no una fecha local),
					// y un offset tipo +02:00 lo acepta pero lo descarta sin convertir la hora.
					data.completedAt = Temporal.PlainDateTime.from(completedAt);
				} catch (error) {
					/*
					 * SÓLO el RangeError significa "la fecha que me mandaste no vale".
					 * Cualquier otro error es un problema MÍO y tiene que salir a la luz.
					 * Ejemplo real: cuando Temporal no estaba disponible, esta línea lanzaba
					 * "ReferenceError: Temporal is not defined" y un catch a pelo lo convertía
					 * en un 400 mintiendo al cliente — me tiró un rato mirando la fecha
					 * cuando el problema era el arranque de Node. Capturar por TIPO, no a bulto.
					 */
					if (!(error instanceof RangeError)) throw error;
					return resp.status(400).json({
						error:
							"completedAt must be an ISO date-time without timezone, e.g. 2026-08-26T10:30:00",
					});
				}
			}
		}

		// update() devuelve la fila ya actualizada (Row | null), así que no hace falta
		// parchear el objeto a mano después: lo que sale de aquí es lo que hay en la BD.
		const todo = await db.orm.public.Todo.where({ id: id }).update(data);

		// 404 y no 400: la petición era correcta, el que no existe es el recurso.
		if (!todo)
			return resp.status(404).json({ error: `Todo with id ${id} not found` });

		// Temporal trae toJSON(), así que esto sale como "2026-08-26T10:30:00" sin tocar nada.
		resp.json(todo);
	};

	public deleteTodo = async (req: Request, resp: Response) => {
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		// const todo = todos.find((todo) => todo.id === id);
		const todo = await db.orm.public.Todo.where({ id: id }).delete();

		if (!todo)
			return resp.status(404).json({ error: `Todo with id ${id} not found` });

		// todos.splice(todos.indexOf(todo), 1); // devuelvo el todo eliminado

		resp.json(todo);
	};
}
