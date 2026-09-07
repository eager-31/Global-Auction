// Validate req.body against a Zod schema. 400 with field errors on failure,
// otherwise req.body is replaced with the parsed value.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      return res.status(400).json({
        error: 'validation failed',
        details: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || '(body)',
          message: issue.message,
        })),
      });
    }
    req.body = result.data;
    return next();
  };
}

export default validate;
