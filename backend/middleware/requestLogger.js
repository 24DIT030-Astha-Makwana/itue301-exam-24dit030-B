function requestLogger(req, res, next) {
  const startedAt = Date.now();
  const requestPath = req.originalUrl.split('?')[0];

  res.on('finish', () => {
    const elapsedMs = Date.now() - startedAt;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${req.method}] [${requestPath}] [${res.statusCode}] [${elapsedMs}ms]`);
  });

  next();
}

module.exports = requestLogger;
