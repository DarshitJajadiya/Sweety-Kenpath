// Creates an Error carrying an HTTP status code. The central error handler
// sends its message to the client, so keep messages user-friendly.
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = httpError;
