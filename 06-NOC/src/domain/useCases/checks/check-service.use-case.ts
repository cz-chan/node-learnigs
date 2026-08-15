// los casos de uso son código que están especializados en una única tarea

export interface CheckServiceUseCase {
	execute(url: string): Promise<boolean>;
}

// si todo sale bien es true, por lo que no es necesario que reciba nada
export type SuccessCallback = () => void;
// aquí tiene sentido que reciba una argumento porque quieres ver el mensaje o enviarlo
export type ErrorCallback = (error: string) => void;

export class CheckService implements CheckServiceUseCase {
	constructor(
		/**
		 * las hacemos readonly para que no cambien los successCallback o errorCallback
		 * en la propia función
		 */
		private readonly successCallback: SuccessCallback,
		private readonly errorCallback: ErrorCallback,
	) {}

	/*
	no lo hago estático pq va a recibir inyección de dependencias y estas dependencias por lo general se hacen a través del constructor. 
	
	Y tiene sentido que NO sea estático y que se necesite la instanciación pq al ser algo que 
	depende de cada URL que mande el usuario, no tendría sentido que siempre fuera la 
	misma a no ser que siempre quieras ver una url en concreto

	en JS puro se haría a través de las factory functions, en ts se puede hacer a través de las
	classes como la POO (para esto Java sí ha sido útil, aprender a usar todo esto)
	*/
	public async execute(url: string): Promise<boolean> {
		try {
			const req = await fetch(url);
			req.ok;
			if (!req.ok) {
				throw new Error(`Error on check service ${url}`);
			}

			this.successCallback();
			// console.log("Service on air", url);

			return true;
		} catch (err) {
			console.log(`${err}`);
			this.errorCallback(`${err}`);
			return false;
		}
	}
}
