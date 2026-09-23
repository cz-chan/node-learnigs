import { Router } from "express";
import { TicketController } from "./controller.ts";
import { TicketService } from "../services/ticket.service.ts";
import { WssService } from "../services/wss.service.ts";

export class TicketRoutes {
	static get routes(): Router {
		const router = Router();

		// recupero la instancia ya inicializada del WSS para inyectarla en el service
		// este .instance SOLO lee si está el servidor inicializado
		const newWssInstance = WssService.instance;

		const service = new TicketService(newWssInstance);
		const ticketController = new TicketController(service);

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
		router.get("/in-progress", ticketController.wipTickets);

		return router;
	}
}
