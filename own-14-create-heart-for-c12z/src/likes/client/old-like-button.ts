/*
	la idea del like btn es tener 2 estados distintos del btn (shown y confirmed)

	la idea de tener 2 es para hacer una actualización optimista, es decir, no tener
	que esperar a la db para actualizar el botón sino, crear un debounce que salte
	cuando hayan pasado x segundos y en ese momento se comparen los estados de los botónes

	esto es para evitar que el usuario vea un botón cargando o en caso de fallo no vea nada

	el confirmed es lo que la db teine guardado y el shown es lo que ve el lector. mientras
	da click el lector, shown siempre va por delante de confirmed hasta que salta ese 
	debounce de 1s y la función send compara ambos resultados.
		- en caso de ser iguales no se manda nada
		- en caso de !=, se hace la petición PUT o DELETE
	

	las funciones funcionan así:

		1o. para la primera obtención de ese count y liked se ejecuta el GET y pasa los 
		valores al shown.set(...) y el render(...) los pinta y guarda el estado en confirmed 
		-> necesito esto primero porque si no tengo nada con lo que comparar, la primera
		comparación sería con algo undefined y no podrías invertir estados
		-> shown siemrpe va antes de render porque lo que pinta siempre tiene que estar guardado

		2o. al hacer click, se activa el onClick y va invirtiendo el shown desde la posición
		que tenía al inicio y va ejecuntando a su ves el render y el showFeedback (pequeña fn que
		muestra un yuju! o un ouch! dependiendo de si like o quita like)

		3o. después de 1s de debounce sin que el visitor haya hecho ninguna acción en el btn
		se compara la última petición del visitor con lo que había en el confirmed y dependiend
		de si son iguales o no, se mantiene igual o se hace la petición PUT/DELETE pertinente 

	cuál es la idea de tener un Map para los botónes y su estado?

		aunque siempre van a haber un único botón de like por página y no sería 
		necesario tener un Map y con datos primitivos para los botones sobraía
		(let confirmed: boolean | undefined; let shown: LikeView | undefined; y let timer: number | undefined;) a día de mañana, si quisiera tener un mismo botón al inicio y otro al final
		habría confllictos y es el Map lo que hace que lo solucione

		esta propuesta es de claude para evitar posibles problemas futuros. quizá el código
		se ve algo más complekjo pero he decidido dejarlo así para practicar con Maps tb
*/

// ===== lógica (TÚ) =====
// se carga desde LikeButton.astro con <script src>: astro lo procesa igual (ts, bundle,
// una vez por pestaña). el contrato con el html son los data-*: data-like-button, data-path.
import { render, showFeedback, type LikeView } from "./old-like-view.ts";

/*
	este confirmed es lo que la db guarda y después usa para comparar con la respuesta del 
	cliente después del debounce por cada uno de los botones.

	el corazón (lo que ve el cliente) cambia al instante (optimista) pero esta petición
	tiene un pequeño debounce que no envia a la db hasta que el cliente no ha dejado de
	presionar like durante x tiempo
*/
const confirmed = new Map<HTMLButtonElement, boolean>();

// este map es el que guarda el estado del like del cliente. tanto el liked como el count
const shown = new Map<HTMLButtonElement, LikeView>();

/*
	añadimos el debounce en el botón.
	como hay un debounce por cada uno de los botónes (si hubier más de uno)
	crea un map para contenerlos y es de tipo btn -> number.
	este number es el id que devuelve el setTimeout que se usa después para
	cancelar el timeout con clearTimeout(id)
*/

const timers = new Map<HTMLButtonElement, number>();

/*
	este sería el 4o "estado" del botón: mientras se está enviando la petición. vigila
	la línea del tiempo que no estaban vigilando los demás.

	- confirmed -> lo que ya tiene guardado el servidor (pasado confirmado)
	- shown -> lo que ve el lector ahora. va por delante de confirmed mientras hace clics
	- timers -> el id del setTimeout del debounce, para poder cancelarlo con clearTimeout
	si vuelve a hacer clic. este evita enviar muchas peticiones seguidas
	- inFlight -> guarda el estado mientras se está enviando la petición. este evita
	enviar dos peticiones a la vez

	creamos un set donde metemos el botón que se está pidiendo la petición. en caso de
	no haber petición, no habrá nada dentro. en caso de haber algo pendiende, no se 
	hará nada mientras esté este set con algo dentro

	mientras haya una petición "en vuelo" y no se haya resuelto, este set estará lleno

*/
const inFlight = new Set<HTMLButtonElement>();

async function loadLike(button: HTMLButtonElement) {
	/*
		este dataset es lo que daacceso a los atributos data-*. en este caso como estoy
		colocando en el botón "data-path={path}" lo que le estoy diciendo es que recoja
		el path que va en data-path

		si fuera  data-like-button sería dataset.likeButton OJO -> el guion pasa a camelCase
	
		el !path return es por si alguien pone algún btn sin el data-path, no haga nada
		ya que ese data-* peude ser string o undefined
	*/
	const path = button.dataset.path;
	if (!path) return;

	/*
		cuando juegas con peticiones o llamadas a una db todo tiene que ir entre
		trycatch pq puede fallar cualquier cosa
	*/
	try {
		// esta es la llamada a la api que hemos creado y está en /api/likes/*
		// no hace falta nada de cookies ya que el propio fetch la manda a la url que se llama
		const resp = await fetch(`/api/likes/${path}`);

		/* 
			como la petición puede fallar, lanzo una excepción con throw para que así puede
			recuperarla el catch.  y como tengo 2 posibles causas de fallo (la red y la api)
			con un simple catch y el !resp.ok (sería un caso distinto a 200-299) me vale para
			lo mismo

			sin el !resp.ok, con un 400/500 leerías el cuerpo de {error} como si fuera 
			{liked, count}, y los dos serían undefined.
		*/
		if (!resp.ok) throw new Error(`GET ${path} -> ${resp.status}`);

		/* 
			la respuesta del fetch en este caso es aquello que estamos diciendo que 
			tiene que devolver likeStatusSchema: { liked: boolean; count: number }
			por eso desestructuramos de la resp el count y liked y le decimos a TS 
			que esperamos un number y boolean
		*/
		const { liked, count }: { liked: boolean; count: number } =
			await resp.json();

		// le pasas el valor del liked que recibes de la resp.json al confirmed para que guarde
		// cual es el estado de ese contenido para el usuario
		confirmed.set(button, liked);

		// creo view para no tener que escribri tantas veces el { liked, count }
		const view: LikeView = { liked, count };

		shown.set(button, view);
		// con render pinto el botón que va a ver el lector con el estado actual de ese btn
		render(button, view);
	} catch (error) {
		// aquí estaría bien tener algú ntipo de logger para guardarlos y no mostar el error
		// con un mensaje genérico tanto el path como el tipo de error no se muestra
		// de esta forma es más sencillo depurar los errores
		console.error(error);

		// renderizo el botón pero de manera que no esté rellenado para que pueda darle
		// ya que si cae aquí habrá habido un problema en la db o con la red
		const view: LikeView = { liked: false, count: null };

		shown.set(button, view);
		render(button, view);
	}
}

/*
	función para enviar la petición a través del botón
	dependiendo de se ha sido un PUT o DELETE

	compara shown con confirmed: si son iguales no envía nada; si no, PUT o DELETE.
	solo una petición en vuelo por botón (inFlight); al responder se vuelve a llamar
	por si el lector cambió de idea mientras tanto. si falla, no se reintenta.

	conocido y aceptado por ahora: si el lector navega (ClientRouter) antes de que salga
	o responda esta petición, la página nueva puede mostrar el total viejo hasta recargar.
	ver docs.md (navegación con ClientRouter / trabajo futuro).
*/
async function send(button: HTMLButtonElement) {
	// la primera línea de send tiene que ser el inFlight para que salga si ya se está enviando alhgo
	if (inFlight.has(button)) return;

	const path = button.dataset.path; // es path porque así es como le he puesto yo al data-*
	const current = shown.get(button); // coges el estado que está viendos el lector

	if (!current || !path) return;

	// compara lo que ve el lector con lo último confirmado por el servidor (del GET inicial
	// o del último PUT/DELETE) y si es igual, no debe hacer nada
	if (current.liked === confirmed.get(button)) return;

	// dependiendo de si liked está en true, es que le ha dado like y por ende, PUT
	// sino, es que le ha quitado el like, esta liked = false -> DELETE
	const method = current.liked ? "PUT" : "DELETE";

	// cuando se va a hacer la petición , justo antes, le añadimos al inFlight
	// el botón para decirle que estamos en proceso. lo que "protejo" es ese fetch que se va a hacer
	inFlight.add(button);

	// trycatch porque estamos juagndo con peticiones a una db que pueden fallar (o la conexión)
	try {
		// hacemos la petición con el método que esperamos
		const resp = await fetch(`/api/likes/${path}`, { method });

		// throw para que salga por el catch
		if (!resp.ok)
			throw new Error(`${method} in ${path} -> ${resp.status} status code`);

		// guardamos la veriable liked como boolean
		const { liked }: { liked: boolean } = await resp.json();

		// pasamos el nuevo valor al confirmed para actualizarlo
		confirmed.set(button, liked);
	} catch (error) {
		console.error(error);
		return; // si falla no se reintenta
	} finally {
		// sí o sí, falle o se haga, tenemos que vaciar el inFight
		inFlight.delete(button);
	}

	// send se llama a si misma (sin await) porque es la función que comprueba qeu shown y
	// confirmed sean iguales y como estoy esperando a que inFlight acabe, el visitor puede
	// haber dado un like o quitarlo mientras esta estaba en vuelo y para comprobarlo necesito
	// volver a llamarla. en caso de que shown y confirmed sean iguales, la llamada sale
	// enseguida (en el if de arriba) y ahí para
	void send(button);
}

// función para el click del btn
function onClick(button: HTMLButtonElement) {
	// cogemos el estado que ve el lector ahora (del GET inicial o de un clic anterior)
	const current = shown.get(button);
	if (!current) return;

	/*
		creamos la funcionalidad del botón
			1. guardamos una variable liked (el estado invertido) para ser más fácil acceder a ella
			2. funcionalidad de like:
				- si count = null -> null. algo ha pasado y no ha venido
				- si hay algún count sumamos o restamos dependiendo de si
				liked es true (+1) o false (-1)
	*/
	const liked = !current.liked;
	const count =
		current.count === null ? null : current.count + (liked ? 1 : -1);

	// renderizamos el btn con la nueva puntuación
	const view: LikeView = { liked, count };
	shown.set(button, view);
	render(button, view);
	showFeedback(button, liked);

	// llamo al timer y actualizo el contador de 1s cada vez que se hace click
	clearTimeout(timers.get(button)); // cancela el anterior
	timers.set(
		button,
		window.setTimeout(() => void send(button), 1000),
	); // pone uno nuevo
}

/*
	función para evitar que las peticiones no mueran si alguien recargar la página miesntras
	la petición aun no se ha enviado (no ha pasado 1s del debounce). la solución a esto es un
	evento pagehide y un fetch con keepalive

	pagehide cubre los casos: cerrar la pestaña, recargar o salir a otra web.
	no cubre navegar a otra página de esta web con ClientRouter (la pestaña no se descarga).
	en esos casos el envío lo hace el timer, que sigue vivo
*/
function flush() {
	for (const [button, view] of shown) {
		// este clear elimina los los sends que podrían haber programados(el flush lo va a hacer)
		clearTimeout(timers.get(button));

		const path = button.dataset.path;

		// si lo que hay que enviar y el confirmed son lo mismo, salta al siguiente elemento
		// del bucle for-of. puede haber varios: con ClientRouter, shown guarda también los
		// botones de las páginas visitadas antes en esta pestaña.
		// si pusiera un return, saldría del bucle y los posibles btns posteriores al que sea
		// igual nunca se ejecutarán
		if (!path || view.liked === confirmed.get(button)) continue;

		// creo la petición dependiendo de si es liked = true o false
		const method = view.liked ? "PUT" : "DELETE";

		// no tiene await porque nadie espera la respuesta, pero sí quieres que se haga
		// y la clave está en el keepalive que le dice al navegador que aunque esa página
		// se cierre, termine la petición
		void fetch(`/api/likes/${path}`, { method, keepalive: true });
	}
}

// necesito envolver esto en una función por "culpa" de astro: este módulo se ejecuta una sola
// vez por pestaña, y con ClientRouter navegar no recarga la página, solo cambia el DOM.
// para que cada página nueva cargue sus botones, la función se llama en "astro:page-load",
// que salta en la primera carga y tras cada navegación. los botones se buscan dentro
// de la función para coger los de la página actual.
function initButtons() {
	// lanzo por cada botón la petición de loadLike
	for (const button of document.querySelectorAll<HTMLButtonElement>(
		"[data-like-button]",
	)) {
		// loadLike es async, así que siempre devuelve una promesa.
		// El void dice: "esta promesa no la espero, y lo hago a propósito" sino parecería
		// que se me ha olvidado el await pero sería lo mimso que poner loadLike(button)
		void loadLike(button);

		// llamamos al btn y le damos la función onClick
		button.addEventListener("click", () => onClick(button));
	}
}
document.addEventListener("astro:page-load", initButtons);

// se escucha en window y no en cada botón, porque el evento es de la página entera por eso
// no va dentro del for
window.addEventListener("pagehide", flush);
