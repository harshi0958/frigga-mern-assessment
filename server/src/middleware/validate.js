import AppError from "../utils/AppError.js";

export default function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      return next(new AppError(result.error.issues[0]?.message ?? "Invalid request", 400));
    }

    req.validated = result.data;
    return next();
  };
}
