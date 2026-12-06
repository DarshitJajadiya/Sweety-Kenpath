const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
// A month has at most 31 × 4 = 124 readings, so 200 lets the frontend load
// a whole month (for the chart) in one request.
const MAX_LIMIT = 200;

// True for a string of digits only, e.g. '3' (not '3.5', '-1' or 'abc')
function isWholeNumber(value) {
  return typeof value === 'string' && /^\d+$/.test(value);
}

// Reads ?page and ?limit from the query string. Both are optional.
// Returns { error } or { page, limit, offset }.
function parsePagination({ page, limit } = {}) {
  if (page !== undefined && (!isWholeNumber(page) || Number(page) < 1)) {
    return { error: 'Page must be a whole number of 1 or more.' };
  }
  if (limit !== undefined && (!isWholeNumber(limit) || Number(limit) < 1 || Number(limit) > MAX_LIMIT)) {
    return { error: `Limit must be a whole number between 1 and ${MAX_LIMIT}.` };
  }

  const pageNumber = page === undefined ? DEFAULT_PAGE : Number(page);
  const pageSize = limit === undefined ? DEFAULT_LIMIT : Number(limit);

  return { page: pageNumber, limit: pageSize, offset: (pageNumber - 1) * pageSize };
}

module.exports = { parsePagination, DEFAULT_LIMIT, MAX_LIMIT };
