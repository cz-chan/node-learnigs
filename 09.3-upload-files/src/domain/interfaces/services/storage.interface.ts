// interfaz para el storage.adapter.ts que le dice qué metodos necesita crear con qué argumentos

export interface Storage {
	/** Construye la ubicación donde vivirá el recurso */
	resolveLocation(...segments: string[]): string;

	/** Prepara la ubicación para recibir ficheros */
	ensureLocation(location: string): Promise<void>;
}
