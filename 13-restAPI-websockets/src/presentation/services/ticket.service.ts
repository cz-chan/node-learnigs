import { UUID } from "../../config/uuid/uuid.adapter.ts";
import type { Ticket } from "../../domain/interfaces/ticket.interface.ts";
import { WssService } from "./wss.service.ts";

export class TicketService {
	private readonly wssService: WssService;

	constructor(wssService: WssService) {
		this.wssService = wssService;
	}

	private readonly _tickets: Ticket[] = [
		// {
		// 	id: UUID.v4(),
		// 	number: 1,
		// 	createdAt: new Date(),
		// 	done: false,
		// },
		// {
		// 	id: UUID.v4(),
		// 	number: 2,
		// 	createdAt: new Date(),
		// 	done: false,
		// },
		// {
		// 	id: UUID.v4(),
		// 	number: 3,
		// 	createdAt: new Date(),
		// 	done: false,
		// },
		// {
		// 	id: UUID.v4(),
		// 	number: 4,
		// 	createdAt: new Date(),
		// 	done: false,
		// },
		// {
		// 	id: UUID.v4(),
		// 	number: 5,
		// 	createdAt: new Date(),
		// 	done: false,
		// },
		// {
		// 	id: UUID.v4(),
		// 	number: 6,
		// 	createdAt: new Date(),
		// 	done: false,
		// },
	];
	// porque lo he hecho manual, sino sería 0 y cuando se vayan creando, se va sumando
	private _lastNumber = this._tickets.length;
	private readonly workingOnTickets: Ticket[] = [];

	public get allTickets(): Ticket[] {
		// devuelvo una copia del array para que no puedan hacer push/splice sobre el original
		return [...this._tickets];
	}

	public get pendingTickets(): Ticket[] {
		// tickets que aún NO están siendo atendidos
		return this._tickets.filter(
			(ticket) => !ticket.handleAtDesk && ticket.done === false,
			// no tienen un escritorio asignado Y están en done === false
		);
	}

	// tickets que SÍ están siendo atendidos pero aún no han sido completados
	public get lastWIPTickets(): Ticket[] {
		// solo quiero mostrar los 4 tickets que están siendo atendidos (imagina que solo hay 4 mesas)
		return (
			this.workingOnTickets
				/**
				 * quito el !done porque así muestra quién está siendo atendido
				 * y además, los tickets que ya hayan sido atendido (hasta llega a 4)
				 *
				 * esto lo podríamos querer para poder ver si neustro turno se ha pasado
				 * y tenemos que renovar turno
				 */
				.filter((ticket) => ticket.handleAtDesk)
				// .filter((ticket) => ticket.handleAtDesk && ticket.done === false)
				// sin el filtro siempre muestra los mismos 4
				.slice(0, 4)
		);
	}

	public get lastTicketNumber() {
		/**
		 * esta forma es un lio porque es "el número del último elemento del array",
		 * no "el último número emitido". Coinciden sólo porque nunca borras.
		 * El día que elimines o filtres, repites número — y un ticket duplicado
		 * en una cola de turnos es un lío real.
		 * 
		// return this._tickets.length > 0 ? this._tickets.at(-1)!.number : 0;
		 */
		return this._lastNumber;
	}

	public createTicket(): Ticket {
		const ticket: Ticket = {
			id: UUID.v4(),
			number: ++this._lastNumber, // este ++ reescribe el campo y mantiene el último valor del campo
			// number: this.nextTicketNumber + 1, // esto con _lastNumber siemrpe daría 7

			createdAt: new Date(),
			done: false,
		};

		this._tickets.push(ticket); // lo añado a la cola

		// cunado se crea uno quiero notificar que se ha creado en la pantalla (ws)
		this.onTicketNumberChanged();

		return ticket;
	}

	// asigna el ticket a un escritorio
	public drawTicket(desk: string): Ticket | null {
		// buscas el primer (find devuelve el primero match) ticket que no tenga un desk asignado
		const nextTicket = this._tickets.find((ticket) => !ticket.handleAtDesk);

		if (!nextTicket) return null;

		nextTicket.handleAtDesk = desk;
		nextTicket.handleAt = new Date();

		// añades el ticket que se empieza a trajar al workingOn
		this.workingOnTickets.unshift(nextTicket); // unshift para colocarlo al inicio del arreglo
		// sin un spread porque así ambas vistas vean el mismo estado y no hay una copia y después sincronizas

		// necesito llamar a esta función para poder hacer que cambie el contador de tickets
		this.onTicketNumberChanged();

		this.workingOnTickets.splice(10); // borra del índice 10 en adelante para no tener lista infinita

		// notificar que está en el desk
		this.onWIPChanged();

		return nextTicket;
	}

	public onFinishedTicket(id: string): Ticket | null {
		const finishedTicket = this._tickets.find((ticket) => ticket.id === id);
		if (!finishedTicket) return null;

		finishedTicket.done = true;
		finishedTicket.doneAt = new Date();
		// innecesario porque ya con el find, y los .done y .doneAt sería suficiente
		// this._tickets.map((ticket) => {
		// 	if (ticket.id === id) {
		// 		ticket.done = true;
		// 		ticket.doneAt = new Date();
		// 	}
		//
		// 	return ticket;
		// });

		return finishedTicket;
	}

	// método para el wss para enviar a "public sendMessage" del wss.service.ts
	// -> type ("on-ticket-count-changed") y payload (this.pendingTickets.length)
	private onTicketNumberChanged() {
		this.wssService.sendMessage(
			"on-ticket-count-changed",
			this.pendingTickets.length,
		);
	}

	// evento de ws para escuchar en la pantalla public.html
	private onWIPChanged() {
		this.wssService.sendMessage("on-wip-changed", this.workingOnTickets);
	}
}
