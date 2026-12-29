import { plateColours } from "./illustration-palette";
import styles from "./RecipePicture.module.css";

type Piece = { x: number; y: number; size: number; colour: string; turn: number | null };

/** The same recipe always gets the same plate. */
function piecesFor(seed: string): Piece[] {
  let state = 0;
  for (const character of seed) state = (state * 33 + character.charCodeAt(0)) % 9973;
  const random = () => {
    state = (state * 16807 + 7) % 2147483647;
    return state / 2147483647;
  };
  return Array.from({ length: 16 }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const distance = random() * 24;
    const size = 4 + random() * 7;
    const strip = index % 3 === 0;
    const turn = strip ? random() * 180 : null;
    const colour = plateColours[Math.floor(random() * plateColours.length)] ?? plateColours[0];
    return { x: 80 + Math.cos(angle) * distance, y: 48 + Math.sin(angle) * distance, size, colour, turn };
  });
}

interface RecipePictureProps {
  recipeId: string;
  title: string;
  /** An uploaded photo. Without one, a plate is drawn. */
  photoUrl?: string | null;
}

export function RecipePicture({ recipeId, title, photoUrl }: RecipePictureProps) {
  if (photoUrl) return <img className={styles.picture} src={photoUrl} alt={title} />;
  return (
    <svg className={styles.picture} viewBox="0 0 160 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="96" className={styles.table} />
      <circle cx="80" cy="48" r="42" className={styles.plate} />
      <circle cx="80" cy="48" r="34" className={styles.well} />
      {piecesFor(recipeId + title).map(({ x, y, size, colour, turn }, index) =>
        turn === null ? (
          <circle key={index} cx={x} cy={y} r={size} fill={colour} />
        ) : (
          <rect
            key={index}
            x={x - 6}
            y={y - 3}
            width={size * 1.9}
            height={size * 0.8}
            rx="3"
            transform={`rotate(${turn} ${x} ${y})`}
            fill={colour}
          />
        ),
      )}
    </svg>
  );
}
