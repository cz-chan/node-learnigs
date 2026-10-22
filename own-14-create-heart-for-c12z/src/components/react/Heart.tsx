import styles from "./likes.module.css";

// solo el icono. relleno u outline lo decide el css de LikeButton según aria-pressed
export default function Heart() {
	return (
		<svg className={styles.heart} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
			<path
				d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3.1 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.7 0 5.9 3.8 4.4 7.2C19.5 16.4 12 21 12 21z"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinejoin="round"
			/>
		</svg>
	);
}
