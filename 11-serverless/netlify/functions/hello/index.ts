import type { Config, Context } from "@netlify/functions";

export default async (req: Request, context: Context) => {
	return new Response("Hello, world!");
};

// el config da una ruta 'bonita', sino sería '/.netlify/functions/*'
export const config: Config = {
	path: "/hello",
};
