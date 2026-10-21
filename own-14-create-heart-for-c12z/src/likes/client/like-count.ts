/*
  la función de este archivo es hacer una única petición para todos los contenidos
  que se muestran en la home (?paths) o en las main pages (?section) y después
  repartir cada uno de los likes de cada uno a su respectivo span ya que tiene como
  identificador el data-path={path} donde este path podría se "biblioteca/the-mom-test"

  la home NO tendrá  data-likes-section mientra que en el section sí
*/

import { renderCount } from "./like-view";

/*
  queiro obtener TODOS los elementos que puedan tener la cuenta de likes. estos llevan
  el data-* como data-like-count (LikeCount.astro): 
  <span class="like-count" data-like-count data-path={path}>
    <Heart />
    <span data-count></span>
  </span>
*/

async function loadCount() {
	// necesito
	const elements = document.querySelectorAll<HTMLElement>("[data-like-count]");

	// si no hay elements, no hay nada eque hacer. sería una página que no hay nada
	if (elements.length === 0) return;

	// necesito una variable donde gaurdar todos los paths de la petición. es decir, todo lo que
	// existe dentro de donde el visitor se encuentra
	const paths: string[] = [];

	// necesito un for-of porque elements es un NodeList y no existe .map pero sí funciona el bucle
	for (const element of elements) {
		const dataset = element.dataset.path;
		if (dataset) {
			paths.push(dataset);
		}
	}

	/*
    ahora necesitamos coger el likesSetion. estops SOLO estarán dentro de las secciones
    y en main dará undefined ya que no existe. OJO: data-likes-section pasa a likesSection
    en camelCase

    en [...slug].ts está el data-like-section:
      <main data-likes-section={props.section}>
				<h1>{props.section}</h1>
				<ul>
					{props.items.map((item) => (
						<li>
							<a href={item.link}>{item.title}</a> <LikeCount path={item.path} />
						</li>
					))}
				</ul>
			</main>
    
    que devuelve la sección en la que te encuentras. en astro esta sección es la ruta en la que estás
    después del dominio
  */
	const section = document.querySelector("main")?.dataset.likesSection;
	console.log({ paths, section });

	/*
    como mi API lee las urls a través de query params, necesito crear una url que este
    backend entienda por eso creo una URLSearchParams

    mi API entiendo 2 tipos de queries: ?section o ?paths por lo que dependiendo de donde esté
    sucedieon la petición, si en una section(como /notas) o en la home le pasaré como prarm
    la section, sino los paths (que habrían en la home) pero unidos con , en un único string

    mi api de la sección espera: /api/likes?section=nombre-de-la-sección-y-ya
    en paths: /api/likes?paths=biblioteca/the-mom-tes,notas/como-aprender-programacion ...

    ojoo que si no colocas bien la palabra section o paths, no sale porque no es la misma que
    la api espera
  */
	const params = new URLSearchParams(
		section ? { section: section } : { paths: paths.join(",") },
	).toString();

	// construyo la url que mi api espera
	const url = `/api/likes?${params}`;

	// creamos la petición dentro de trycatch porque algo podría fallar: conexion, db, backend...
	try {
		// mandamo la url
		const resp = await fetch(url);
		if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

		// sacamos del resp.json() los distintos {paths: count}
		const counts: Record<string, number> = await resp.json();

		// hacemos un bucle forof para coger de cada data-* de cada elemento el path al que corresponde
		for (const element of elements) {
			const path = element.dataset.path;

			// si no hay path, continua con el siguiente y no salgas del bucle hasta acabar
			if (!path) continue;

			// pintamos el número que necesita: el elemento a puntar (span) y el path que estaría dentro
			// del counts. en caso de no estarlo, pintamos un 0
			renderCount(element, counts[path] ?? 0);
		}
	} catch (error) {
		console.error(error);

		// si hubiera algún error a la hora de renderizar, lis counts ni paths deberían salir por lo que
		// se devuelve null en el mismo bucle forof
		for (const element of elements) {
			// y para ser coherente, si un path no muestra el count, ninguno lo muestra por eso todo los
			// elements aquí pasan a ser null
			renderCount(element, null);
		}
	}
}

// necesito envolver esto en una funcioón por "culpa" de astro ya que al usar ClientRoute
// le estoy diciendo al navegardor que lo que ya tiene ejecutado una vez, no lo vuelva a ejecutar
// pero en mi caso praa visualizar los likes de manera dinámica necesito que se vuelva a ejecutar este
// código, tengo que llamar a al afunción dentro de un "astro:page-load"
// - > document.addEventListener("astro:page-load", loadCount);
document.addEventListener("astro:page-load", loadCount);
