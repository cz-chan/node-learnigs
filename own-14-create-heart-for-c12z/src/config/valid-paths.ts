import { getCollection } from "astro:content";
import { COLLECTION_KEYS, ContentRoute } from "./collection-keys.ts";

// conjunto de paths que existen de verdad: solo estos aceptan likes (404 si no)
const paths = new Set<string>();

// for…of (no map/forEach) para que el await espere cada colección antes de seguir
for (const key of COLLECTION_KEYS) {
	const entries = await getCollection(key);

	for (const entry of entries) {
		// misma función que genera los links → el path validado y el guardado coinciden
		paths.add(ContentRoute.getPath(entry));
	}
}

// ReadonlySet: fuera de este archivo solo se puede leer (.has), no añadir
export const VALID_PATHS: ReadonlySet<string> = paths;
