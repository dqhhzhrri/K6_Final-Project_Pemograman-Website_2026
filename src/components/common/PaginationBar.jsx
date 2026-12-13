export default function PaginationBar({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 10,
  loading = false,
  onPageChange,
  onLimitChange,
  limitOptions = [6, 10, 20],
}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const start = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const end = Math.min(total, safePage * limit);

  const pageNumbers = [];
  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(safeTotalPages, safePage + 2);
  for (let p = startPage; p <= endPage; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <nav
      aria-label="Navigasi halaman"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-300 bg-[#F9F8F5] px-4 py-3 text-sm text-stone-700"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium text-stone-600">
          {total === 0
            ? 'Menampilkan 0 data'
            : `Menampilkan ${start}–${end} dari ${total} data (Hal. ${safePage}/${safeTotalPages})`}
        </span>

        {onLimitChange && (
          <label className="inline-flex items-center gap-1.5 text-xs text-stone-600">
            <span>Per halaman:</span>
            <select
              aria-label="Jumlah data per halaman"
              className="rounded-full border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 focus:border-stone-800 focus:outline-none"
              value={limit}
              disabled={loading}
              onChange={(e) => onLimitChange(Number(e.target.value))}
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange?.(safePage - 1)}
          className="rounded-full border border-stone-400 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          ‹ Sebelumnya
        </button>

        {startPage > 1 && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={() => onPageChange?.(1)}
              className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
            >
              1
            </button>
            {startPage > 2 && <span className="px-1 text-stone-400">…</span>}
          </>
        )}

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            disabled={loading}
            aria-current={num === safePage ? 'page' : undefined}
            onClick={() => onPageChange?.(num)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              num === safePage
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            {num}
          </button>
        ))}

        {endPage < safeTotalPages && (
          <>
            {endPage < safeTotalPages - 1 && <span className="px-1 text-stone-400">…</span>}
            <button
              type="button"
              disabled={loading}
              onClick={() => onPageChange?.(safeTotalPages)}
              className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
            >
              {safeTotalPages}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={loading || safePage >= safeTotalPages}
          onClick={() => onPageChange?.(safePage + 1)}
          className="rounded-full border border-stone-400 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Berikutnya ›
        </button>
      </div>
    </nav>
  );
}
