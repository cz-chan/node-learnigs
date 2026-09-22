import type { Request, Response } from "express";

export class TicketController {
	// DI - WssService
	constructor() {}

	public getTickets = async (req: Request, resp: Response) => {
		resp.json("getTicket");
	};
	public getLastTicketNumber = async (req: Request, resp: Response) => {
		resp.json("getLastTicketNumber");
	};
	public pendingTickets = async (req: Request, resp: Response) => {
		resp.json("pendingTickets");
	};
	public createTicket = async (req: Request, resp: Response) => {
		resp.json("createTicket");
	};
	public drawTicket = async (req: Request, resp: Response) => {
		resp.json("drawTicket");
	};
	public ticketInProgress = async (req: Request, resp: Response) => {
		resp.json("ticketInProgress");
	};
	public ticketDone = async (req: Request, resp: Response) => {
		resp.json("ticketDone");
	};
}
