// "Showing 11–20 of 46 readings" with Previous / Next buttons.
// `pagination` comes from the API: { page, limit, total, totalPages }
function Pagination({ pagination, onPageChange }) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;

  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label="Readings pages">
      <span className="muted">
        Showing {first}–{last} of {total} {total === 1 ? 'reading' : 'readings'}
      </span>

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      )}
    </nav>
  );
}

export default Pagination;
