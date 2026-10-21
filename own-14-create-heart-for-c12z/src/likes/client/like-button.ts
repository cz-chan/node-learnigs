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
*/

// ===== lógica (TÚ) =====
// se carga desde LikeButton.astro con <script src>: astro lo procesa igual (ts, bundle,
// una vez por página). el contrato con el html son los data-*: data-like-button, data-path.
// showFeedback se importará en el 8a.2 (importarla sin usarla da error con noUnusedLocals)
import { render, showFeedback, type LikeView } from "./like-view.ts";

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
	función para el click del btn
*/
function onClick(button: HTMLButtonElement) {
	// cogemos el botón actual que tenemos (es el que viene del GET)
	const currentBtn = shown.get(button);
	if (!currentBtn) return;

	/*
		creamos la funcionalidad del botón
			1. guardamos una variable likes para ser más fácil acceder a ella
			2. funcionalidad de like:
				- si botón = null -> null. algo ha pasado y no ha venido
				- si el botón tiene algún count sumamos o restamos dependiendo de si
				liked es true (+1) o false (-1)
	*/
	const liked = !currentBtn.liked;
	const count =
		currentBtn.count === null ? null : currentBtn.count + (liked ? 1 : -1);

	// renderizamos el btn con la nueva puntuación
	const view: LikeView = { liked, count };
	shown.set(button, view);
	render(button, view);
	showFeedback(button, liked);
}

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
