import { useEffect, useRef, useState } from "react";
import type { LikeView } from "../../likes/client/like-view.ts";
import Heart from "./Heart.tsx";
import styles from "./likes.module.css";

/*
	localstorage es una función que tiene el navegador que permite guardar texto plano
	entre sesiones y de manera "permanente" en el usuario

	lo que tengo que hacer con el localStorage es un readCache y un saveCahe

	en el readCache (solo necesito el path):
		1. obtener de la caché el string que haya (si === null, return null, no habíua caché)
		2. transformar ese string a algo de tipo unknown con .parse
		3. validar los tipos de ese unknown diciéndo qué es lo que tiene que tener y ser
		4. devuelvo un LikeView que sería lo que debería haber en la caché, sino null ya que
		al ser opcional, no hay errores de lectura

	en el saveCache (necesito el path y el objeto a guardar, el like: LikeView):
	  1. no me hace falta validar nada porqeu ya viene validaddo de la db
		2. el objeto like hay que pasarlo a string (stringify)
		3. lo mandas al strorage con .setItem(path, obj)
		4. en caso de error; hubo un error al guardar en la caché
		
	asset-> https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

		tenemos varios puntos donde se toca el localStorage:

			1º: sería cuando el lector llega a la página y antes de que se haga cualquier fetch,
		se lee el storage y se coloca el objeto como el setShown provisional hasta que se haga
		el GET
			2º: se realiza el fetch y se compueba que si el count != null se cambia este storage por 
		los nuevos valores
			3º: en el onClick el nuevo estado del objeto se guarda como el nuevo localStorage.

	de este modo el lector solo varía un parpadeo repentino al pasar del 1º al 2º
*/
function readCache(path: string): LikeView | null {
	// para trabajar con localStorage también es necesario hacerlo dentro de un trycatch
	try {
		// cogemos el obj en forma de string del localStorage y si es null (no hay), no leemos nada
		const raw = localStorage.getItem(`likes:${path}`);
		if (raw === null) return null;

		// damos el tipo unknown a la data ya que no sabemos qué es lo que vamos a obtener pero sí
		// sabemos qué es lo que queremos un {liked: boolean, count: number} por lo que hacemos todas
		// las validaciones pertinentes (en positivo) y si todas pasan, devolvermos el obj, sino null
		const data: unknown = JSON.parse(raw);
		if (
			typeof data === "object" &&
			data !== null &&
			"liked" in data && // le decimos que tiene que haber algo con el nombre liked
			typeof data.liked === "boolean" && // ese lliked tiene que ser boolean
			"count" in data && // le decimos que tiene que haber algo con el nombre count
			typeof data.count === "number" // ese count debe ser un número
		)
			return { liked: data.liked, count: data.count };

		return null;
	} catch (error) {
		console.error(error);
		// al ser  la caché algo opcional, en caso de error, no pasaría nada
		return null;
	}
}

// este devuelve void porque lo único que hace es guardar en caché, no tiene que devolver nada
// recibe tanto el path como los likes ya que es lo que necesita para guardarlo
function saveCache(path: string, likes: LikeView): void {
	try {
		// hay que hacer un stringify porque solo se peude enviar string tipo '{"liked":true,"count":32}'
		const data = JSON.stringify(likes);

		// en este punto no necesitaríamos validar nada ya que lo que viene es de la db
		// y eso ya estaría validado en otros puntos a excepción del readCache

		localStorage.setItem(`likes:${path}`, data);

		// removeItem solo haría falta si quisieras dejar la clave vacía, y aquí no es el caso
	} catch {
		// al ser  la caché algo opcional, en caso de error, no pasaría nada
		console.error("error saving in cache");
	}
}

// solo el path: liked y count dependen de la cookie del lector → los pide el navegador
type Props = { path: string };

export default function LikeButton({ path }: Props) {
	// ===== lógica (TÚ) =====

	/*
		lo que ve el lector (corazón + número). es estado porque al cambiar hay que repintar.
		empieza sin número (count null) hasta que llega el GET

		el uso de un useState es lo mismo que en vanilla usar los mapas para guardar los 
		estados de los objetos. al no haber este state en vJS, necesitas usar alguna estructura
		para guardar las cosas y que se mantengan entre los cambios
	*/
	const [shown, setShown] = useState<LikeView>({
		liked: false,
		count: null,
	});

	/*
		el useRef guarda en memoria un valor y no se repinta aunque se re-renderice (a no ser que yo
		se lo indique). RE-RENDERICE !== RECARGAR LA PÁGINA. revargar si lo destruye y lo vuelve a cargar
		el re-render hace que no se renderice de nuevo porque ese valor persiste

		el motivo de usar este ref es para guardar en. primera instancia, antes de que la primera
		petición GET llegue al lector y pueda ver la cantidad de likes y si tiene liked en true, 
		el valor que tiene el liked. en este caso, es null y no permito que el usuario haga ninguna
		petición al backend para evitar una desincronización con la db.

		por lo que al inicio, confirmed = null = "aún no sé qué tiene el servidor" (hasta que
		llegue la petición GET)
		en el momento que llegue, confirmed pasa a tener el estado del liked (true/false) y este
		siempre se guarda en memoria al instante y no se repinta.

		porque segun la docs, lo que queremos es un debounce de 1s para generar la petición. ese debounce
		se crea en el botón y cuando acaba ese 1s, se compara con aquello que sabemos seguro que es 
		el estado de la db, el confirmed.
		por lo que, si el liked != confirmed, se hace la petición PUT/DELETE, sino no se hace nada.
	*/
	const confirmed = useRef<boolean | null>(null);

	/*
		wanted guarda el último liked que ve el lector. es un useRef porque la ref es el mismo
		objeto en todos los renders: send, flush y el setTimeout (creados en renders anteriores)
		leen siempre el valor de ahora, mientras que shown es una constante de cada render.
		se compara con confirmed: si != se hará PUT/DELETE.

		el wanted SIEMPRE tiene que estar al día con shown, por lo que se actualiza en
		los mismos sitios donde se llama a setShown con un liked

		timer guarda el id del setTimeout del debounce, para poder cancelarlo con clearTimeout
		en el siguiente clic. inFlight = true mientras hay un PUT/DELETE sin responder
	*/
	const wanted = useRef<boolean>(false);
	const timer = useRef<number | undefined>(undefined);
	const inFlight = useRef<boolean>(false);

	/*
		el flush es para mandar la petición pendiente aún cuando el usuario se ha ido
		(cierra pestaña, recarga o comabia de web) -> pagehide para evitar que no se pierda
		ese like. aunque no pasaría nada, no sería significativo no tenerlo, lo hago para 
		saber cómo se hace y que esto puede existir y pasar
	
		solo se ejecuta al salir: en pagehide (cerrar, recargar, otra web) o al desmontar la isla
		(navegar a otra página del sitio con ClientRouter). y solo envía si confirmed != wanted
	*/
	function flush() {
		// cancela el debounce pendiente: el envío se hace aquí, ya, no dentro de 1 s
		clearTimeout(timer.current);

		// no envía si confirmed = wanted (no hay nada pendiente) o si confirmed es null:
		// aún no ha llegado la respuesta del GET → no sé qué hay en la db → no envío
		// (si no, un lector con like que sale antes del GET mandaría un DELETE sin haber hecho clic)
		if (confirmed.current === wanted.current || confirmed.current === null)
			return;

		// si wanted es true, significa que quiere dar like por ende, PUT, sino DELETE
		const method = wanted.current ? "PUT" : "DELETE";

		// sin await: nadie espera la respuesta (la página se va). keepalive le dice al navegador
		// que termine la petición aunque la página ya no exista
		void fetch(`/api/likes/${path}`, { method, keepalive: true });
	}

	// este efecto no envía nada: decide CUÁNDO se llama a flush (flush decide QUÉ enviar).
	// con [] se ejecuta una vez DESPUÉS de montar, y su cleanup una vez al desmontar.
	// registrar flush una sola vez vale porque flush solo lee refs (siempre al día), no shown
	useEffect(() => {
		// no ejecuta flush: lo registra para que el navegador lo llame cuando haya pagehide
		// (cerrar pestaña, recargar o ir a otra web)
		window.addEventListener("pagehide", flush);

		// cleanup: React lo ejecuta al desmontar. con ClientRouter, Astro desmonta la isla al
		// navegar a otra página del sitio, y ahí NO hay pagehide. hace dos cosas:
		return () => {
			// 1. quita el listener que montó este componente; si no, se queda colgado y en el
			// próximo pagehide se ejecutaría un flush de una isla muerta (la isla nueva registra el suyo)
			window.removeEventListener("pagehide", flush);

			// 2. envía ya lo pendiente (navegar dentro del sitio). es la primera vez que se ejecuta flush
			flush();
		};
	}, []);

	// usamos useEffect porque siginifica "despues de pintar, ejecuta esto, dependiendo de X"
	useEffect(() => {
		async function loadLike() {
			try {
				const resp = await fetch(`/api/likes/${path}`);

				if (!resp.ok) throw new Error(`GET ${path} -> ${resp.status}`);

				const { count, liked }: LikeView = await resp.json();

				// guardo el liked dentro del confirmed ya que si ha llegado hasta aquí es que el primer
				// GET a la db ha sido 200
				confirmed.current = liked;

				// guardo el estado del liked en el wanted para que persista
				wanted.current = liked;

				// pongo en el like tanto el count como el liked de lo que me devuelva la db
				setShown({ liked, count });

				// 2º punto de control del localStorage -> actualizamos el valor si count != null
				if (count !== null) {
					// guardamos el caché para que este sea su nuevo caché por defecto
					saveCache(path, { liked, count });
				}
			} catch (error) {
				console.error(error);
				/*
				si por cualquier motivo la petición no se ha podido hacer (red o status !=200-299)
				y cae en el catch, le doy al confirmed.current (esto es el valor actual) false
				para que el botón siga respondiendo y el lector pueda dar like si quiere.
				con null el botón quedaría muerto: null = "aún no sé qué tiene el servidor" y
				onClick ignora los clics.
				suponer false no rompe nada aunque sea falso (el lector ya tenía like): PUT y
				DELETE son idempotentes, así que en el peor caso sale una petición que no cambia
				la db, y su respuesta corrige confirmed
				*/
				confirmed.current = false;

				// guardo el estado del liked en el wanted para que persista
				wanted.current = false;

				// si falla, liked false pero count null para que no salga ningún número y es una deuda
				// que se queda ahí
				setShown({ liked: false, count: null });
			}
		}

		// 1º punto del localStorage para que el usuario no esté esperando sin nada a que la petición se de
		const cache = readCache(path); // creamos una variable cache que puede ser null o LikeView
		if (cache !== null) {
			// si no es null, queremos que sea eso lo que vea el lector porqeu sería lo mismo
			// que ya vio en su momento
			setShown(cache);
		}

		/*
			no espero ningún await porque
				1o: no puedo -> await solo funciona dentro de una función async. 
				La función del efecto (useEffect(() => { … })) no es async, y no puede serlo: 
				React espera que devuelva nada o el cleanup, no una promesa

				2o: no lo necesito -> await sirve para esperar un resultado y usarlo después
				Pero después de loadLike() no hay nada que dependa de ella. loadLike se encarga 
				sola de todo cuando llega la respuesta: guarda confirmed y llama a setShown. Nadie 
				fuera necesita saber cuándo termina

				pongo void delante para mostrar que no es que se me haya olvidado el await sino
				que nadie espera al loadLike, cuando este se resuelva, el mismo se pinta ya uqe
				llama al setShown({...})
		*/
		void loadLike();

		// sin cleanup (return () => {}): path nunca cambia en esta isla, así que no hay una
		// respuesta vieja que ignorar. y si la isla se desmonta antes de que llegue, React 18+
		// ignora el setShown sin error

		// depende de path para que SOLO se ejecute en el momento que cambie el path, es decir,
		// solo cuando cambie la ruta se puede volver a ehjecutar el fetch
	}, [path]);

	function onClick() {
		// esta tiene que ser la primera línea ya que si el confirmed es null, significa que aún no
		// ha llegado la petición GET inicial por lo que no podemos dejar que el usuario dé like:
		// cuando llegara el GET, su setShown pisaría el clic (el lector vería ❤️ y volvería a 🤍)
		if (confirmed.current === null) {
			showLoading(); // mientras sea null, miestro el cargando
			return;
		}

		// invierto liked una sola vez y lo uso para todo (setShown y showFeedback).
		// ojo: setShown no cambia shown en esta función; shown es una constante de este render
		// y sigue con el valor viejo (el nuevo llega en el siguiente render, en otra constante),
		// por eso no se lee shown después del setShown.
		// count: si es null (no sé el total) sigue null; si no, +1 al dar like y -1 al quitarlo
		const liked = !shown.liked;
		const count = shown.count === null ? null : shown.count + (liked ? +1 : -1);

		// guardo el estado del liked en el wanted para que persista
		wanted.current = liked;

		setShown({ liked, count });

		// 3º punto de contacto con la caché. en cualquier acción que se haga donde count != null
		// significarçia un nuevo estado de la caché por lo que tenemos que guardarla
		if (count !== null) {
			saveCache(path, { liked, count });
		}

		showFeedback(liked);

		// debounce: send solo se ejecuta tras 1 s sin clics.
		// setTimeout devuelve un id del envío programado; lo guardo en timer.current.
		// en cada clic cancelo el envío anterior (clearTimeout con su id) y programo uno nuevo,
		// así la cuenta de 1 s vuelve a empezar. en el 1er clic timer.current es undefined
		// y clearTimeout(undefined) no hace nada
		clearTimeout(timer.current);
		timer.current = window.setTimeout(send, 1000);
	}

	/*
		send hace el PUT/DELETE (el useEffect con fetch es solo el GET inicial). la llama el
		debounce de onClick 1 s después del último clic, y ella misma al terminar.
		está dentro del componente porque usa las refs y path.

		cuándo envía:
			- si no hay otra petición en vuelo (inFlight false): solo una a la vez
			- si confirmed != wanted.current
	*/
	async function send() {
		// la primera linea: si hay una petición en vuelo salgo; el void send() del final la recogerá
		if (inFlight.current === true) return;

		// si lo que quiere el lector (wanted) es lo mismo que lo confirmado en la db, no se hace nada
		// es wanted.current y no shown.liked porque setShown nunca cambia esa constante.
		// Lo que hace es pedir un render nuevo, y ese render crea otra shown. Las funciones
		// creadas en el render anterior siguen viendo la vieja para siempre por lo que
		// siempre va un click por detrás
		if (confirmed.current === wanted.current) return;

		// necesito el method por el cual se va a hacer la petción dependiendo de si liked ya está o no
		// y es por lo mismo aquí que uso el wanted.current y no el shown.liked para cambiar las peticiones
		const method = wanted.current ? "PUT" : "DELETE";

		try {
			// justo antes del fetch (porque si pasa el if es que era false) el inFlight ahora es true
			inFlight.current = true;

			const resp = await fetch(`/api/likes/${path}`, { method });

			// throw y no return para que pueda saltar al catch
			if (!resp.ok)
				throw new Error(`${method} in ${path} -> ${resp.status} status code`);

			const data: LikeView = await resp.json();
			// console.log(data, confirmed.current);

			confirmed.current = data.liked;
		} catch (error) {
			console.error(error);
			return; // si falla no se reintenta la petrición
		} finally {
			// pase lo que pase, siempre pasamos el inFlight a false para no guardar un estado en true
			inFlight.current = false;
		}

		// mientras esta petición estaba en vuelo, el lector pudo hacer clic otra vez; ese send
		// salió en el 1er if (inFlight true) y el clic quedó sin enviar. por eso, al terminar,
		// vuelvo a llamar a send: inFlight ya es false (lo puso el finally), así que decide la
		// comparación: si wanted !== confirmed envía el estado final; si son iguales sale y para.
		// void: nadie espera esta llamada. si hubo error no llega aquí (return del catch, no se reintenta)
		void send();
	}

	// ===== UI (yo) =====

	// "yuju!" / "ouch!" al pulsar. cada clic crea un id nuevo → el span cambia de key →
	// React lo monta de cero → la animación css vuelve a empezar (sustituye al truco de offsetWidth)
	const [feedback, setFeedback] = useState<{ text: string; id: number } | null>(
		null,
	);
	function showFeedback(liked: boolean) {
		setFeedback({ text: liked ? "yuju!" : "ouch!", id: Date.now() });
	}
	// mismo mensaje flotante, para un clic que se ignora porque el GET aún no ha llegado
	function showLoading() {
		setFeedback({ text: "cargando…", id: Date.now() });
	}

	return (
		<button
			type="button"
			className={styles.likeButton}
			aria-pressed={shown.liked}
			onClick={onClick}
		>
			<Heart />
			{/* texto para lector de pantalla en vez de aria-label: aria-label pisaría el número */}
			<span className={styles.srOnly}>me gusta</span>
			{/* count null = sin número (cargando o error): el span no se pinta, así no deja hueco */}
			{shown.count !== null && (
				<span className={styles.count}>{shown.count}</span>
			)}
			{feedback && (
				<span
					key={feedback.id}
					className={styles.feedback}
					aria-hidden="true"
				>
					{feedback.text}
				</span>
			)}
		</button>
	);
}
