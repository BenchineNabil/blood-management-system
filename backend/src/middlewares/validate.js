import ApiError from '../utils/ApiError.js';

export default (schemas) => (req, _res, next) => {
    req.validated = {};

    for (const key of ["params", "query", "body"]) {
        if (!schemas[key]) continue;

        const result = schemas[key].safeParse(req[key] ?? {});

        if (!result.success) {
            const details = result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }));

            // The frontend shows only the top-level message.
            const { field, message } = details[0];
            return next(
                new ApiError(400, field ? `${field} : ${message}` : message, details)
            );
        }

        req.validated[key] = result.data;
    }

    next();
};
