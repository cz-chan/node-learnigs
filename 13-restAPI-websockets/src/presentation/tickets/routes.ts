import { Router } from "express";
import { TicketController } from "./controller.ts";

export class TicketRoutes {
	static get routes(): Router {
		const router = Router();
		const ticketController = new TicketController();

		// rutas get para ver los tickets
		router.get("/", ticketController.getTickets);
		router.get("/last", ticketController.getLastTicketNumber); // ver el último ticket
		router.get("/pending", ticketController.ticketInProgress); // ver los tickets pendientes

		// rutas para subir tickets
		router.post("/", ticketController.createTicket);

		// asignación de tickets a escritorios -> tb podría ser put pq estás actualizando el ticket
		router.get("/draw/:desk", ticketController.drawTicket);
		// obtener el id del ticket
		router.put("/done/:ticketId", ticketController.ticketDone);

		// obtener los tickets 'in progress'
		router.get("/in-progress", ticketController.ticketInProgress);

		return router;
	}
}
