export class CreateTodoDTO {
	readonly text: string;

	/*
	 * un private constructor es que solo se puede llamar a ese método DENTRO de la clase,
	 * no en instancias (por eso se entra siempre por el static create()).
	 *
	 * OJO: aquí NO puedo usar "parameter properties": constructor(public readonly text: string).
	 * Node ejecuta el .ts en modo strip-only: BORRA los tipos, no transpila. Y una parameter
	 * property no es un tipo, es azúcar (syntactic sugar) que GENERA código (this.text = text),
	 * así que Node revienta con ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX.
	 *
	 * Para resolverlo, se declara el campo y se asigna a mano.
	 */
	private constructor(text: string) {
		this.text = text;
	}

	static create(props: {
		[key: string]: any;
	}): [string, undefined] | [undefined, CreateTodoDTO] {
		/*
      dependiendo de lo que llegue, podrá ser una u otra undefined, si no llega texto, 
      le paso un texto (el error) con el error y sin el DTO u alrevés, si me llega el text, 
      le paso el DTO pero el "error" no
      */
		const { text } = props;
		// validación de las props

		if (!text || text.length === 0)
			// tp queremos que se pueda crear un text vacio
			return ["Text property is required", undefined];

		return [undefined, new CreateTodoDTO(text)];
	}
}
