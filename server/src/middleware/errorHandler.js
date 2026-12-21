export default function errorHandler(error, _req, res, _next) {
  const statusCode =
    error.statusCode ??
    (error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
  if (statusCode >= 500) {
    console.error(error);
  }
  return res.status(statusCode).json({
    error: {
      message: statusCode >= 500 ? "Internal server error" : error.message,
    },
  });
}
