// ===== lógica (TÚ) — paso 8a.5 =====
// se carga desde LikeCount.astro con <script src>. se ejecuta UNA vez por página,
// aunque haya 28 LikeCount.
// - pintar: import { renderCount } from "./like-view.ts"  (impórtalo cuando lo uses)
// - todos los LikeCount: document.querySelectorAll<HTMLElement>("[data-like-count]")
// - su path: el.dataset.path
// - página de sección: <main data-likes-section="biblioteca">  → ?section=
//   home: <main> sin ese atributo                              → ?paths=
// - pintar: renderCount(el, n)  ·  error: renderCount(el, null) en todos
export {};
