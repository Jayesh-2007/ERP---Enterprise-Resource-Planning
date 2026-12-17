import { AppError } from './error.middleware.js';

/**
 * Validate request body/query/params against a Zod schema.
 */
export function validateRequest(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new AppError('Validation failed', 400, result.error.flatten().fieldErrors)
      );
    }
    req[source] = result.data;
    return next();
  };
}
