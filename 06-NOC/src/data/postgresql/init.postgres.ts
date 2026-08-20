import { PrismaPg } from "@prisma/adapter-pg";
import { envs } from "../../config/plugins/envs.ts";
import { PrismaClient } from "../../../generated/prisma/client.ts";

export const adapter = new PrismaPg({ connectionString: envs.POSTGRES_URL });
export const prisma = new PrismaClient({ adapter });
