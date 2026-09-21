// https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
// no lo hago con la doc porque no he instalado octokit pero se podría hacer. creo una class

import type { NextFunction, Request, Response } from "express";
import { TextEncoder } from "node:util";
// import { subtle } from "node:crypto";

export class GithubSha256Middleware {
	public readonly secretToken: string;

	constructor(secretToken: string) {
		this.secretToken = secretToken;
	}

	private static encoder = new TextEncoder();

	public verifyGithubSignature = async (
		req: Request,
		resp: Response,
		next: NextFunction,
	) =>
		/*
    necesito que sea arrow (es un estandar en los controllers) sino el this. se rompe 
     */
		{
			// esto viene en la doc de github
			// si lo pones entre strings siempre va a ser string por lo que evitas problemas futuros
			const xHubSignature = `${req.headers["x-hub-signature-256"]}`;

			const body = JSON.stringify(req.body);

			const secret = this.secretToken; // no puedo usar this. con static

			const isValid = await GithubSha256Middleware.verifySignature(
				secret,
				xHubSignature,
				body,
			);

			if (isValid) {
				next();
			} else {
				resp.status(401).json({ error: "invalid signature" });
			}
		};

	private static async verifySignature(
		secret: string,
		header: string,
		payload: string,
	): Promise<boolean> {
		try {
			let parts = header.split("=");
			let sigHex = parts[1];

			if (sigHex === undefined) return false;
			if (parts[0] !== "sha256") return false;

			let algorithm = { name: "HMAC", hash: { name: "SHA-256" } };

			let keyBytes = GithubSha256Middleware.encoder.encode(secret);
			let extractable = false;
			let key = await crypto.subtle.importKey(
				"raw",
				keyBytes,
				algorithm,
				extractable,
				["sign", "verify"],
			);

			let sigBytes = GithubSha256Middleware.hexToBytes(sigHex);
			let dataBytes = GithubSha256Middleware.encoder.encode(payload);
			let equal = await crypto.subtle.verify(
				algorithm.name,
				key,
				sigBytes,
				dataBytes,
			);

			return equal;
		} catch (error) {
			console.error(error);

			return false;
		}
	}

	private static hexToBytes(hex: string) {
		let len = hex.length / 2;
		let bytes = new Uint8Array(len);

		let index = 0;
		for (let i = 0; i < hex.length; i += 2) {
			let c = hex.slice(i, i + 2);
			let b = parseInt(c, 16);
			bytes[index] = b;
			index += 1;
		}

		return bytes;
	}
}
