import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// contenido de prueba que imita las colecciones de c12z.
// el `id` de cada entrada es el nombre del archivo sin extensión (p. ej. "the-mom-test").
// `status` imita el estado de c12z: "wip" sirve para decidir si acepta likes.
const schema = z.object({
	title: z.string(),
	status: z.enum(["upload", "wip"]),
});

const collection = (folder: string) =>
	defineCollection({
		loader: glob({ pattern: "**/*.md", base: `./src/content/${folder}` }),
		schema,
	});

export const collections = {
	books: collection("books"),
	notes: collection("notes"),
	projects: collection("projects"),
	biases: collection("biases"),
	mentalModels: collection("mentalModels"),
	designLaws: collection("designLaws"),
};
