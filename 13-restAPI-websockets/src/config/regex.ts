export const regex = {
	email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
	// 6 caracteres o más. [\s\S] y no "." porque el "." no matchea saltos de línea
	password: /^[\s\S]{6,}$/,
	exclude_api_startWith: /^\/(?!api).*/,
};
