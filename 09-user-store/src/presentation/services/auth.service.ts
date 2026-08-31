import { BcryptAdapter } from "../../config/bcrypt/bcrypt.adapter.ts";
import { UserModel } from "../../data/mongodb/models/user.model.ts";
import { LoginUserDTO } from "../../domain/dtos/auth/login-user.dto.ts";
import type { RegisterUserDTO } from "../../domain/dtos/auth/register-user.dto.ts";
import { UserEntity } from "../../domain/entities/user.entity.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { JWTGenerator } from "../../config/jwt/jwt.adapter.ts";
import type { EmailService } from "./email.service.ts";

export class AuthService {
	//DI
	/*
	necesito pasar las JWT al AuthService pero si no quiero tener dependencias oculatas con envs
	necesito que el AuthService se inicialice, donde se está llamando, en la parte más alta
	de la app, con esa envs.JWT_SEED. 
	
	Esto es lo que solo debería conocer la capa más alta que conoce al usaurio, y no las
	reglas de negocio. En esta solo digo que me hace falta y las voy pasando capa a capa
	hasta llegar a la del usuario, es decir, al presentation/auth/routes.ts
	*/

	private readonly jwt: JWTGenerator;
	private readonly emailService: EmailService;

	constructor(jwt: JWTGenerator, emailService: EmailService) {
		this.jwt = jwt;
		this.emailService = emailService;
	}

	/**
	 * Fernando crea métodos de 2 formas:
	 *
	 *  1. public method_name( param ) { function }
	 *  2. method_name = ( paramas ) => { function }
	 *
	 * Diferencia real: el `this`.
	 *
	 *  1. Método del prototype: se comparte entre todas las instancias, pero
	 *     pierde el `this` si lo pasas suelto como callback
	 *     (ej. `router.post('/', service.registerUser)` → `this` undefined).
	 *     Hay que hacer bind: `service.registerUser.bind(service)`.
	 *
	 *  2. Arrow como propiedad de instancia: captura el `this` de la clase al
	 *     construirse, así que se puede pasar como callback sin bind. A cambio
	 *     se crea una copia de la función por cada instancia y no es
	 *     sobreescribible por herencia de forma normal.
	 *
	 * Regla práctica: arrow si la función va a viajar como callback
	 * (handlers de Express, listeners); método normal si siempre se llama
	 * como `service.metodo()`. Aquí el controller llama
	 * `this.authService.registerUser(...)`, así que el método normal vale.
	 *
	 *  son la misma función; lo único distinto es de dónde saca el this.
	 * La forma 1 lo recibe en la llamada (y lo pierde si la separas del objeto,
	 * es decir, al hacer la instancia), la forma 2 lo lleva puesto de fábrica.
	 */

	// en arquitectura limpia, el registerUser debería ser UN CASO DE USO y no un servicio
	public async registerUser(registerUserDTO: RegisterUserDTO) {
		const hasEmailExist = await UserModel.findOne({
			email: registerUserDTO.email,
		});
		if (hasEmailExist) throw CustomError.badRequest("Email already exist!");

		// si el usuario no existe, se crea, y como cuando vas a grabar cosas en DBs,
		// siempre teines que hacerlo a través de un necesitas trycatch
		try {
			const user = new UserModel(registerUserDTO); // esto crea nuestro usuario
			// await user.save(); // <- esta es la forma de guardar el usuario en la db, con solo esto, nos
			// devuelve todo el objeto con id y contraseña visible, necesitas encriptarla
			// (aquí sí debo mandar la password o el hast porque es la forma que tengo
			// después para validar y comprar la contraseña cuando quiera entrar o cmabiarla)

			/* 
      para que la contraseña no se envie se pueden hacer varias cosas:

        1. destructurar el userEntity como {password, ...rest} y al enviar el rest,
        esto ya vendría sin la password y enviar el propio operador como return + el token
        para verificar el user:
        -> const { password, ...rest } = userEntity;
        -> return { ...rest };
      
        2. se crea un método distinto del fromObj ( en mi caso toPublic() ) sin la contraseña 
        pero que dependa de que siempre tenga o hacer la validación de que tenga.
      
        3. si fuera un objeto lo que viene, se le puede hacer un delete de la propiedad:
        -> const plainUser = user.toObject(); // doc de mongoose -> objeto plano
        -> delete plainUser.password;

        -> return plainUser;
      */
			const userEntity = UserEntity.fromObj(user).toPublic();

			// paso 1: encriptar constraseña (gracias al bcrypt)
			user.password = BcryptAdapter.hash(registerUserDTO.password);
			await user.save(); // guardas el user DESPUÉS de encriptar

			// paso 2: usar JWT para mantener la autenticación del usuario
			/*
			(lo uso a través de pasarlo al routes para que no hayan dependencias
			ocultas porque si lo uso aquí estaría creándolas)
			*/
			// paso 3: enviar email de confirmación
			await this.sendEmailValidationLink(userEntity.email); // daria igual con userEntity que use.

			return userEntity;
		} catch (error) {
			throw CustomError.internalServer(`${error}`);
		}
	}

	public async loginUser(loginUserDTO: LoginUserDTO) {
		const hasUserExist = await UserModel.findOne({
			email: loginUserDTO.email,
		});
		// si NO existe, error 400 -> pq estamos haciendo login -> redirigir si no existe a register
		if (!hasUserExist)
			throw CustomError.badRequest("Email or password are not exist!");

		// si SÍ existe, se hace el hasMatch
		const hasMatch = BcryptAdapter.compare(
			loginUserDTO.password,
			hasUserExist.password,
		);
		if (!hasMatch)
			throw CustomError.badRequest("Email or password are not valid"!);

		// no hace fañta el trycatch
		// try {
		// 	const user = new UserModel(loginUserDTO);
		// 	const userEntity = UserEntity.fromObj(user);
		// } catch (error) {
		// 	throw CustomError.internalServer(`${error}`);
		// }
		const userEntity = UserEntity.fromObj(hasUserExist).toPublic();

		/*
		la creación del token puede fallar y es un 500 code pero no es necesario
		hacer un trycatch en este .service.ts porque el handleError del controller
		ya lo coge.

		Además, la pregunta no es si usar trycatch sino, cómo falla el generateToken.
		Este adapter puede devolver null (if (err) return resolve(null);) así lo has
		configurado por lo que, necesitas coger ese error aquí a través de un if (!token).

		El token puede generarse a través de solo el id o además, con el email. Ten en cuenta
		qeu si no existe la semilla que está en el jwt.adapter es fácil de hacer ingeniería 
		inversar y saber tanto el id (aunque estará bcrypted) como el email
		*/
		const token = await this.jwt.generateToken({
			id: hasUserExist.id,
			// email: hasUserExist.email,
		});
		if (!token)
			throw CustomError.internalServer("Error with token generation!");

		return {
			user: userEntity,
			token: token,
		};
	}

	/**
	 * crear métodos con arrow function tiene ciertas ventajas y desventajas:
	 * 	-> public validateEmail = async () => {};   // arrow: propiedad de instancia
	 * 	-> public async validateEmail () {};        // clásica: método del prototype
	 *
	 * 	- desventajas de usar arrows:
	 * 		- no están en el .prototype.{metodo} sino en cada instancia, por lo que NO se
	 * pueden mockear con jest.spyOn(Clase.prototype, "metodo"): el spy sustituye la función
	 * del prototype y la arrow ni la mira
	 * 		- crea una copia de la función por cada instancia y no una única compartida
	 * 		- no hay super.{metodo}() ni override limpio por herencia: se sobrescribe por
	 * orden de campos, no por cadena de prototipos
	 *
	 * 	- ventajas de usar arrows:
	 * 		- IDENTIDAD ESTABLE de la función (identidad de la FUNCIÓN, nada que ver con la
	 * entidad de negocio): svc.handler === svc.handler siempre. Como NO crea una función
	 * nueva en cada acceso, puedes hacer add/remove con la misma referencia:
	 * 			-> emitter.on("x", svc.handler); emitter.off("x", svc.handler);   ✅
	 * 		  Con .bind() esto falla EN SILENCIO: cada .bind() devuelve una función nueva,
	 * 		  así que el off() no encuentra la que registraste y el listener queda colgado
	 * 		- blinda el contexto: call/apply/bind no la afectan, nadie puede "secuestrar" el this
	 * 		- se crea en el constructor por lo que puede capturar valores de los campos de la
	 * clase, pero no existe hasta ser instanciado
	 *
	 * 	(NO es una desventaja: "no sirve como constructor". Un método clásico tampoco se
	 * 	puede usar con new, así que no es una diferencia entre las dos formas)
	 *
	 *
	 * El usar una u otra forma dependerá de:
	 *
	 * 	0. ¿El método usa this.algo?
	 * 		Si NO usa this para nada (todo entra por parámetro) no es ni arrow ni clásica:
	 * es STATIC. No hay this que perder, así que la pregunta ni se plantea.
	 * Ej: BcryptAdapter.hash() / UserEntity.fromObj()
	 *
	 * 	1. (más importante) ¿La función se separa de su objeto?
	 * 		Es decir, si viaja sola. Detección mecánica: ¿escribes su nombre SIN "()" después?
	 * 			-> router.post("/x", ctrl.registerUser)   sin () -> viaja    -> arrow
	 * 			-> this.authService.registerUser(dto)     con () -> no viaja -> clásica
	 * 		Al entregarla suelta, quien la llama (Express) la invoca sin punto delante. Y el
	 * this de una clásica se resuelve EN LA LLAMADA, mirando lo que hay a la izquierda del
	 * punto: sin punto -> this undefined. Los argumentos sí se los pasan; lo único que se
	 * pierde es el this, o sea el acceso a las dependencias del constructor.
	 *
	 * 	2. ¿Qué vas a testear y cómo?
	 * 		Si mockeas con jest.spyOn(Clase.prototype, "metodo") necesitas la CLÁSICA, porque
	 * el spy va al prototype a sustituir la función y la arrow no está ahí (no es por el this).
	 * Si mockeas la instancia (svc.metodo = jest.fn()) o inyectas dobles por el constructor,
	 * da igual cuál uses.
	 *
	 * 	3. ¿Vas a tener herencia?
	 * 		Si vas a hacer "extends", sobrescribir métodos o llamar a super.{metodo}(),
	 * necesitas una clásica (no arrow)
	 *
	 * 	4. ¿Necesitas identidad estable en la función?
	 * 		Si vas a registrar y desregistrar la misma referencia (on/off de listeners),
	 * necesitas la ARROW. Identidad = misma referencia de función, NO que devuelva lo mismo.
	 *
	 * Árbol de decisión:

			¿el método usa this.algo?
			├─ no  → STATIC (arrow vs clásica: irrelevante)
			└─ sí  → ¿se pasa suelta como callback?
							├─ no  → CLÁSICA (siempre)
							└─ sí  → ¿spyOn del prototype en tests?
											├─ sí → clásica + bind en el constructor (*)
											└─ no → ¿herencia?
															├─ sí → clásica + bind (*)
															└─ no → ARROW

		(*) letra pequeña del bind: this.metodo = this.metodo.bind(this) congela una copia en
		el constructor, así que un spyOn(prototype) instalado DESPUÉS de crear la instancia ya
		no la afecta. Solo funciona si espías antes de instanciar.

		Cuarta salida, y la que menos ata: no separar nunca la función y envolverla cuando 
		la vas a uar -> router.post("/x", (req, res) => ctrl.registerUser(req, res))
		Así ctrl.registerUser puede seguir siendo clásica, mockeable y heredable.

		Es una forma de corregir el no haberla hecho arrow
	 */

	// esto podrñía ser un propio caso de uso
	private async sendEmailValidationLink(email: string) {
		const token = await this.jwt.generateToken({ email });
		if (!token) throw CustomError.internalServer("Error getting token!");

		const link = `http://localhost:3000/api/auth/validate-email/${token}`;

		const html = `
			<h1>Validate your email</h1>
			<p>Click on the following link to validate your email</p>
			</br>
			<a href="${link}">Validate your email: ${email}</a>
		`;

		const emailOptions = {
			to: email,
			subject: "Validate your email",
			htmlBody: html,
		};

		const hasSent = await this.emailService.sendEmail(emailOptions);
		if (!hasSent)
			throw CustomError.internalServer(
				"Error sending the email. Please try again later!",
			);

		return true;
	}

	// esto podria ser un caso de uso ⬇️
	public async validateEmail(token: string) {
		const payload = await this.jwt.validateToken(token, (p) =>
			typeof p.email === "string" ? { email: p.email } : null,
		);

		// el token viene mal
		if (!payload) throw CustomError.unauthorized("Invalid token!");

		const { email } = payload as { email: string };

		// error del email pero por la parte del que construyó el backend porque no lo ha enviado en el token
		if (!email) throw CustomError.internalServer("Email not in token");

		const user = await UserModel.findOne({ email });

		// si el usuario ya no existe o alguien lo borró de manera intencionada o por casualidad
		if (!user) throw CustomError.internalServer("Email not exist");

		user.emailValidated = true; // si todo va bien, el validated pasa a true
		await user.save(); // actualiza el estado del user

		return true;
	}
}
