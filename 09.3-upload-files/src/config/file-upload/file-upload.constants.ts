export const VALID_TYPES = ["users", "products", "categories"] as const;
export const VALID_EXTENSIONS = [
	"png",
	"jpg",
	"jpeg",
	"webp",
	"gif",
	"avif",
] as const;

export type ValidTypes = (typeof VALID_TYPES)[number];
export type ValidExtensions = (typeof VALID_EXTENSIONS)[number];

export const FILE_FIELD = "file";
export const FOLDER_SAVE_UPLOADED_FILES = "uploads";
