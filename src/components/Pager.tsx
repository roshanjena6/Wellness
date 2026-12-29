import { clampPage, pageCount, pagerItems, rangeText } from "@/domain/paging";
import styles from "./Pager.module.css";

interface PagerProps {
  /** Zero-based. */
  page: number;
  size: number;
  total: number;
  /** Plural noun, such as "entries". */
  noun: string;
  onChange: (page: number) => void;
}

export function Pager({ page: wanted, size, total, noun, onChange }: PagerProps) {
  if (!total) return null;
  const pages = pageCount(total, size);
  const page = clampPage(wanted, total, size);
  const text = rangeText(page, size, total, noun);
  if (pages === 1) return <p className={`muted small ${styles.all}`}>{text}</p>;
  const go = (next: number) => () => {
    onChange(next);
  };
  return (
    <nav className={styles.pager} aria-label={`Pages of ${noun}`}>
      <span className="muted" aria-live="polite">
        {text}
      </span>
      <div className={styles.buttons}>
        <button type="button" disabled={page === 0} onClick={go(page - 1)}>
          Previous
        </button>
        {pagerItems(page, pages).map((item) =>
          item.kind === "gap" ? (
            <span key={item.key} className={styles.gap} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item.page}
              type="button"
              className={styles.number}
              aria-label={`Page ${item.page + 1}`}
              aria-current={item.page === page ? "page" : undefined}
              onClick={go(item.page)}
            >
              {item.page + 1}
            </button>
          ),
        )}
        <button type="button" disabled={page === pages - 1} onClick={go(page + 1)}>
          Next
        </button>
      </div>
    </nav>
  );
}
