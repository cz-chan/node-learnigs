import type { Request, Response } from "express";
import type { TicketService } from "../services/ticket.service.ts";

export class TicketController {
	private readonly ticketService: TicketService;
	constructor(ticketService: TicketService) {
		this.ticketService = ticketService;
	}

	// muestra todos los tickets existentes
	public getTickets = (req: Request, resp: Response) => {
		resp.json(this.ticketService.allTickets);
	};

	// muestra el último número de ticket añadido
	public getLastTicketNumber = (req: Request, resp: Response) => {
		resp.json(this.ticketService.lastTicketNumber);
	};

	// muestra los 4 primeros tickets en la pantalla. son los 4 que les tocan primero, los últimos llamados
	public wipTickets = (req: Request, resp: Response) => {
		resp.json(this.ticketService.lastWIPTickets);
	};

	// cuando un ticket se crea por primera vez
	public createTicket = (req: Request, resp: Response) => {
		resp.status(201).json(this.ticketService.createTicket());
	};

	// cuando un ticket tiene asignada una mesa: handleAtDesk === 'una mesa X'
	public drawTicket = (req: Request<{ desk: string }>, resp: Response) => {
		// la ruta /:desk solo matchea un segmento, así que desk siempre va a ser
		// un string único por lo que necesito el Request<{desk: string}> para decírselo a TS, que por
		// defecto asume string|string[] (express 5 permite params repetidos).
		const { desk } = req.params;

		// necesito una validación de que de que haya un ticket pendiente
		const ticket = this.ticketService.drawTicket(desk);

		if (!ticket) {
			resp.status(404).json({ message: "there are not pending tickets" });
			return;
		}

		resp.json(ticket);
	};

	// cuando está en un desk pero aún no está done === true
	public ticketInProgress = (req: Request, resp: Response) => {
		resp.json(this.ticketService.inProgressTickets);
	};

	// recoge cuando un ticket ha terminado -> done === true y doneAt !== undefined
	public ticketDone = (req: Request<{ ticketId: string }>, resp: Response) => {
		const { ticketId } = req.params;
		// es ticketId porque lo defino en el routes
		// -> router.put("/done/:ticketId", ticketController.ticketDone);

		const ticket = this.ticketService.onFinishedTicket(ticketId);

		if (!ticket) {
			resp.status(404).json({ message: "ticket not found" });
			return;
		}

		resp.json({ message: "ticket done", status: "ok", ticket });
	};
}
