// imita `collection-keys.ts` de c12z: las claves de las colecciones de astro.
// tu mapa colección → sección usará `satisfies Record<CollectionKey, string>`.
export const COLLECTION_KEYS = [
	"books",
	"notes",
	"projects",
	"biases",
	"mentalModels",
	"designLaws",
] as const;

export type CollectionKey = (typeof COLLECTION_KEYS)[number];

// necesito este objeto para mapear las main routes que existene en el proyecto
// necesito que esté en español porque es lo que va a estar obligatoriamente en la
// url, no necesariamente es porque el contenido es en español. es por donde vive el contenido
// esta será la FUENTE DE LA VERDAD junto con las propias rutas del contenido, siempre deben coincidir
export const COLLECTION_SECTIONS = {
	books: "biblioteca",
	notes: "notas",
	projects: "proyectos",
	biases: "behavior/sesgos", // https://c12z.io/behavior/sesgos
	mentalModels: "behavior/modelos-mentales", // https://c12z.io/behavior/modelos-mentales
	designLaws: "behavior/diseño", //! https://c12z.io/behavior/dise%C3%B1o (esta url la arreglaremos)
} satisfies Record<CollectionKey, string>;

/*
construye el path (biblioteca/the-mom-test) y el link (/biblioteca/the-mom-test)
a partir de la colección y el id del contenido. es la única fuente para ambos,
así el path que guarda la db y el href de la página no pueden desincronizarse.

se normaliza a NFC porque una misma letra (ñ) puede escribirse de dos formas en
unicode: compuesta (U+00F1) o "n" + tilde combinable (U+0303). se ven igual pero
como strings son distintos, y la db los trataría como paths diferentes.

ojo: NFC NO decodifica la url. "dise%C3%B1o" → "diseño" lo hace decodeURIComponent,
y eso va en el endpoint (lo que llega del navegador), no aquí (el id viene del archivo).
*/
export type ContentRef = { collection: CollectionKey; id: string };
export class ContentRoute {
	private constructor() {}

	public static getPath(entry: ContentRef): string {
		return `${COLLECTION_SECTIONS[entry.collection]}/${entry.id}`.normalize(
			"NFC",
		);
	}

	public static getLink(entry: ContentRef): string {
		return `/${ContentRoute.getPath(entry)}`;
	}
}
