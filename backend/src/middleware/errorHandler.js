// 404 for any route that was not matched
function notFound(req, res) {
  res.status(404).json({ error: 'Route not found.' });
}

// Central error handler. Errors with a `status` (e.g. validation) are sent
// as-is; anything else is logged and returned as a generic 500.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  const status = err.status || 500;

  if (status === 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status === 500 ? 'Something went wrong. Please try again.' : err.message,
  });
}

module.exports = { notFound, errorHandler };
