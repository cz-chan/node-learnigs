// this file was copied from 06-NOC/src/config/envs.ts
import { loadEnvFile } from "node:process";

try {
	loadEnvFile();
} catch {
	console.log("Error en el loadEnvFile");
}

function getString(key: string): string {
	const value = process.env[key];

	if (value === undefined || value === "")
		throw new Error(`Missing env variable: ${key}`);
	return value;
}

export function getNumber(key: string): number {
	const raw = getString(key);
	const value = Number(raw);

	if (Number.isNaN(value))
		throw new Error(
			`Environment variable ${key} must be a number, got "${raw}"`,
		);
	return value;
}

export function getPort(key: string): number {
	const value = getNumber(key);

	if (!Number.isInteger(value) || value < 0 || value > 65535)
		throw new Error(
			`Environment variable ${key} must be a valid port (0-65535), got "${value}"`,
		);
	return value;
}

export function getEmail(key: string): string {
	const validateEmailWithRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/gi;
	const value = getString(key);

	if (!validateEmailWithRegex.test(value))
		throw new Error(
			`Environment variable ${key} must be a valid email, got "${value}"`,
		);
	return value;
}

export function getPassword(key: string): string {
	const value = getString(key);

	if (value.length < 16) {
		throw new Error(
			`Password must contain at least 16 characters. Your pass contain only ${key.length}`,
		);
	}

	return value;
}

export const envs = {
	// donde está corriendo en desarrollo la app
	PORT: getPort("PORT"),

	// la ruta donde están todos los archivos (UI) que el usuario ve
	PUBLIC_PATH: getString("PUBLIC_PATH"),
} as const;
