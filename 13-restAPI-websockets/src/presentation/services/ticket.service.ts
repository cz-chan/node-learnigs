import { UUID } from "../../config/uuid/uuid.adapter.ts";
import type { Ticket } from "../../domain/interfaces/ticket.interface.ts";

export class TicketService {
	private readonly _tickets: Ticket[] = [
		{
			id: UUID.v4(),
			number: 1,
			createdAt: new Date(),
			done: false,
			doneAt: new Date(),
		},
		{
			id: UUID.v4(),
			number: 2,
			createdAt: new Date(),
			done: false,
			doneAt: new Date(),
		},
		{
			id: UUID.v4(),
			number: 3,
			createdAt: new Date(),
			done: false,
			doneAt: new Date(),
		},
		{
			id: UUID.v4(),
			number: 4,
			createdAt: new Date(),
			done: false,
			doneAt: new Date(),
		},
		{
			id: UUID.v4(),
			number: 5,
			createdAt: new Date(),
			done: false,
			doneAt: new Date(),
		},
		{
			id: UUID.v4(),
			number: 6,
			createdAt: new Date(),
			done: false,
			doneAt: new Date(),
		},
	];
}
