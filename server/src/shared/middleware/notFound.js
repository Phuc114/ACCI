function notFound(req, res) {
  res.status(404).json({
    message: `Khong tim thay endpoint ${req.method} ${req.originalUrl}`,
  });
}

module.exports = notFound;
