import { ChevronLeft, ChevronRight } from "lucide-react";

const getPages = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("...");
  pages.push(total);

  return pages;
};

const Pagination = ({ page, pages, onChange }) => {
  if (pages <= 1) return null;

  const base =
    "flex h-10 min-w-10 items-center justify-center rounded border px-3 text-sm transition";

  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className={`${base} border-line text-neutral-300 hover:border-gold disabled:opacity-40`}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      {getPages(page, pages).map((p, i) =>
        p === "..." ? (
          <span key={`dots-${i}`} className="px-1 text-muted">
            ...
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`${base} ${
              p === page
                ? "border-gold bg-gold text-ink"
                : "border-line text-neutral-300 hover:border-gold"
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        type="button"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
        className={`${base} border-line text-neutral-300 hover:border-gold disabled:opacity-40`}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
};

export default Pagination;