import { useEffect, useRef, useState } from "react";
import type { LikeView } from "../../likes/client/like-view.ts";
import Heart from "./Heart.tsx";
import styles from "./likes.module.css";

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
		este wanted lo vamos a usar para guardar el estado del liked del shown del lector entre los 
		renders ya que un useRef no cambia. queremos esto para mantener la persistencia del estado
		que lee el lector vs confirmed y después compararlas. si != se hará PUT/DELETE.

		el wanted SIEMPRE teine que estar al día con shown y setShown por lo que se tiene que llamar
		en aquellos sitios donde este shown se actualiza

		es útil para el debounce y que este wanted almacena el valor del shown en todo momento.
		si el usuario dejha de hacer click, es cuando se compara. por eso también necesitamos +
		el debounce timer (setTimeout) que guarda el id del timer para comparar cuál es el último
		y no ejecutar los anteriores
	*/
	const wanted = useRef<boolean>(false);
	const timer = useRef<number | undefined>(undefined);
	const inFlight = useRef<boolean>(false);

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
		// ojo: setShown no cambia shown en esta función; shown sigue siendo el valor viejo
		// hasta el siguiente render, por eso no se lee shown después del setShown.
		// count: si es null (no sé el total) sigue null; si no, +1 al dar like y -1 al quitarlo
		const liked = !shown.liked;
		const count = shown.count === null ? null : shown.count + (liked ? +1 : -1);

		// guardo el estado del liked en el wanted para que persista
		wanted.current = liked;

		setShown({ liked, count });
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
		creo esta función send dentro de este componente porque me hace falta para los
		debounces y saber si ya hay alguna petición en vuelo y cortar aquellas que vayan
		detrás y para las peticiuones PUT/DELETE ya que el useEffect con el fetch es el GET,
		no son los PUTs/DELETEs

		por tantop, es la lçogica que se haría si la petición se manda. cúando se hace una petición?
			- si inFlight != true se podría
			- si confirmed != wanted.current
	*/
	async function send() {
		// la primera linea: si hay un inFlight tengo que salirme porque no quiero enviar hasta acabar
		if (inFlight.current === true) return;
		// inFlight.current = false; // no hace falta porqeu por defecto ya sería false si pasa el if

		// si lo que ve el usuario es lo mismo que lo que hay en la db, no se hace nada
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
