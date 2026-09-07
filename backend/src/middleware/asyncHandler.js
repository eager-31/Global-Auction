// Forward async route errors to Express's error handler (Express 4 won't).
export default function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
