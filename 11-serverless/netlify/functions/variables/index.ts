import type { Config, Context } from "@netlify/functions";
import { loadEnvFile } from "node:process";
import { envs } from "../../../src/config/envs.ts";

try {
	loadEnvFile();
} catch {
	console.error("error loading loadEnvFile");
}

export default async (req: Request, context: Context) => {
	const IMPORTANT_VARIABLE = envs.IMPORTANT_VARIABLE;

	if (!IMPORTANT_VARIABLE) {
		throw new Error("Missing IMPORTANT_VARIABLE");
	}

	return new Response(`${IMPORTANT_VARIABLE}`);
};

// el config da una ruta 'bonita', sino sería '/.netlify/functions/*'
export const config: Config = {
	path: "/variables",
};
