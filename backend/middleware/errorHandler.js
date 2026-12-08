function notFoundHandler(_req, _res, next) {
  const error = new Error('Route not found.');
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = Number(error.statusCode || error.status) || 500;
  let message = error.message || 'Internal server error.';

  if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with these details already exists.';
  } else if (error.name === 'ValidationError' || error.name === 'CastError' || error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = error.type === 'entity.parse.failed' ? 'The request body contains invalid JSON.' : error.message;
  }

  if (statusCode >= 500) {
    console.error('Unhandled API error:', error);
    message = 'Internal server error.';
  }

  return res.status(statusCode).json({ success: false, message });
}

module.exports = { errorHandler, notFoundHandler };
