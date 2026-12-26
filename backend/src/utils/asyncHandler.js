// Express 4 does not catch rejected promises in async handlers.
// This wrapper forwards any thrown error to the error middleware.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
