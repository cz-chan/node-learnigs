import "temporal-polyfill/global";
import { loadEnvFile } from "node:process";
loadEnvFile();

import postgres from "@prisma/orm-postgres/runtime";
import type { Contract } from "./contract.d.ts";
import contractJson from "./contract.json" with { type: "json" };

// de esta forma no pueden pasar los test de jest
// export const db = postgres<Contract>({
// 	contractJson,
// 	url: process.env["POSTGRES_URL"]!,
// });

export const db = postgres<Contract>({
	/*
	 * El round-trip NO es decorativo: jest crea los módulos JSON en otro realm de V8 y el
	 * validador de contrato de Prisma rechaza el objeto ("must be scalar..." sobre algo que
	 * ya es scalar). Re-parsearlo lo reconstruye con el Object.prototype del contexto actual.
	 * Fuera de los tests es un no-op.
	 */
	contractJson: JSON.parse(JSON.stringify(contractJson)),
	url: process.env["POSTGRES_URL"]!,
});
