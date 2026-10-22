import { useState } from "react";
import type { LikeView } from "../../likes/client/like-view.ts";
import Heart from "./Heart.tsx";
import styles from "./likes.module.css";

// solo el path: liked y count dependen de la cookie del lector → los pide el navegador
type Props = { path: string };

export default function LikeButton({ path }: Props) {
	// ===== lógica (TÚ) =====

	// 8c.2: esto pasa a ser estado (useState). de momento fijo para ver el markup
	const shown: LikeView = { liked: false, count: null };

	function onClick() {
		// 8c.2 (TÚ): invertir shown + count ±1 + showFeedback. de momento solo el feedback
		console.log("clic en", path);
		showFeedback(!shown.liked);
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
			{/* count null = sin número (cargando o error) */}
			<span className={styles.count}>{shown.count ?? ""}</span>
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
