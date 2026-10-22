// ===== UI (yo) =====
// solo pinta: recibe un estado y lo refleja en el DOM. la lógica (fetch, clics,
// debounce) vive en like-button.ts / like-count.ts y llama a estas funciones.

export type LikeView = { liked: boolean; count: number | null }; // count null = sin número

// pinta un LikeButton entero a partir del estado que ve el lector
export function render(button: HTMLButtonElement, view: LikeView) {
	button.setAttribute("aria-pressed", String(view.liked));
	const countEl = button.querySelector<HTMLElement>("[data-count]");
	if (countEl)
		countEl.textContent = view.count === null ? "" : String(view.count);
}

// "yuju!" / "ouch!" al pulsar (no al responder: va con la actualización optimista)
// la animación (subir + desvanecer) está en el CSS de LikeButton.astro, clase .visible
export function showFeedback(button: HTMLButtonElement, liked: boolean) {
	const el = button.querySelector<HTMLElement>("[data-feedback]");
	if (!el) return;
	el.textContent = liked ? "yuju!" : "ouch!";
	// reiniciar la animación en clics seguidos: quitar la clase, forzar al navegador a
	// recalcular (leer offsetWidth) y volver a ponerla; sin el paso del medio no se repite
	el.classList.remove("visible");
	void el.offsetWidth;
	el.classList.add("visible");
}

// pinta el total de un LikeCount. null = sin número (error al cargar o aún cargando)
export function renderCount(el: HTMLElement, count: number | null) {
	const countEl = el.querySelector<HTMLElement>("[data-count]");
	if (countEl) countEl.textContent = count === null ? "" : String(count);
}
