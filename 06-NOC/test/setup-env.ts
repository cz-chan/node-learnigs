/**
 * Carga .env.test antes de cada suite.
 *
 * No uso dotenv: util.parseEnv() es la API nativa de Node (el mismo parser que usa
 * `node --env-file=...`).
 *
 * Por qué no `process.loadEnvFile(".env.test")`, que sería lo obvio: jest ejecuta los
 * tests en un sandbox con una COPIA de process.env, mientras que loadEnvFile escribe en
 * el env real del proceso -- los tests nunca verían esas variables. Parseando el archivo
 * y asignando a mano, las variables acaban en el process.env que ve el test.
 *
 * Y por qué no `node --env-file` directamente en el script de package.json: ese flag no
 * se puede pasar por NODE_OPTIONS ("--env-file= is not allowed in NODE_OPTIONS"), que es
 * la única vía para inyectar flags al jest que arranca pnpm.
 *
 * setupFiles corre en cada worker y antes de importar los módulos del test, así que
 * src/config/plugins/envs.ts ya encuentra las variables cuando se evalúa.
 */
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const parsed = parseEnv(readFileSync(".env.test", "utf8"));

// Las variables que ya vengan del entorno real (p. ej. en CI) mandan sobre el archivo.
for (const [key, value] of Object.entries(parsed)) {
	process.env[key] ??= value as string;
}
