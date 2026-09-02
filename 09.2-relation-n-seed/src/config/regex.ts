export const regex = {
	email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
	// 6 caracteres o más. [\s\S] y no "." porque el "." no matchea saltos de línea
	password: /^[\s\S]{6,}$/,
	// ObjectId de Mongo: 24 caracteres hexadecimales
	mongoId: /^[0-9a-fA-F]{24}$/,
};
