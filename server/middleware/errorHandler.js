import mongoose from 'mongoose';
import HttpError from './HttpError.js';

// Turns any error into { status, message, details }.
function toResponse(err) {
  // 1. Our own errors
  if (err instanceof HttpError) {
    return { status: err.status, message: err.message, details: err.details };
  }

  // 2. Mongoose schema validation
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return { status: 400, message: 'Validation failed', details };
  }

  // 3. Cast errors: a malformed id, or a wrong type in an update (e.g. dueDate: "abc")
  if (err instanceof mongoose.Error.CastError) {
    if (err.kind === 'ObjectId') {
      return { status: 400, message: 'Invalid id' };
    }
    return {
      status: 400,
      message: 'Validation failed',
      details: [{ field: err.path, message: `Invalid value for ${err.path}` }],
    };
  }

  // 4. Duplicate key from a unique index
  if (err.code === 11000) {
    const details = Object.keys(err.keyValue ?? {}).map((field) => ({
      field,
      message: `${field} already exists`,
    }));
    return { status: 409, message: 'Duplicate value', details };
  }

  // 5. Malformed JSON body (thrown by express.json())
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'Invalid JSON' };
  }

  // 6. Anything else: generic message only, never leak internals
  return { status: 500, message: 'Internal server error' };
}

// Four parameters: this is what makes Express treat it as an error handler.
export default function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const { status, message, details } = toResponse(err);

  if (status >= 500) {
    console.error(err); // full error stays on the server
  }

  const body = { error: { status, message } };
  if (details && details.length > 0) {
    body.error.details = details;
  }
  res.status(status).json(body);
}
