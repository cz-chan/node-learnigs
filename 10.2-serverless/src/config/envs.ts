import { loadEnvFile } from "node:process";
import { regex } from "./regex.ts";

try {
	loadEnvFile();
} catch (error) {
	console.error("error loading loadEnvFile in envs.ts", error);
}

function getString(key: string): string {
	const value = process.env[key];

	if (value === undefined || value === "")
		throw new Error(`Missing env variable: ${key}`);
	return value;
}

export function getNumber(key: string): number {
	const raw = getString(key); // valido que viene como string
	const value = Number(raw); // la paso a Number

	if (Number.isNaN(value))
		throw new Error(
			`Environment variable ${key} must be a number, got "${raw}"`,
		);
	return value;
}

function getPort(key: string): number {
	const value = getNumber(key); // no me hace falta validar si viene porque ya lo haces en el getNumber con el getString

	if (!Number.isInteger(value) || value < 0 || value > 65535)
		throw new Error(
			`Environment variable ${key} must be a valid port (0-65535), got "${value}"`,
		);
	return value;
}

export function getEmail(key: string): string {
	const value = getString(key); // ya se valida si viene con el getString

	if (!regex.email.test(value))
		throw new Error(
			`Environment variable ${key} must be a valid email, got "${value}"`,
		);
	return value;
}

export function getPassword(key: string): string {
	const value = getString(key); // ya se valida si viene con el getString

	if (value.length < 16) {
		throw new Error("Password must contain at least 16 characters");
	}

	return value;
}

export function getToken(key: string): string | number {
	let value: string | number = "";

	if (key.length < 20) return "The key must be contain at least 20 characters";

	if (typeof key === "string") {
		value = getString(key);
	}

	if (typeof key === "number") {
		value = getNumber(key);
	}

	return value;
}

export const envs = {
	PORT: getPort("PORT"),
	DISCORD_WEBHOOK: getString("DISCORD_WEBHOOK"),
	SECRET_AUTH_TOKEN: getString("SECRET_AUTH_TOKEN"),
} as const;
