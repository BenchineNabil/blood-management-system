
import ApiError from "../utils/ApiError.js";

export function notFound(req, _res, next) {
    next(
        new ApiError(
            404,
            `Route not found: ${req.method} ${req.originalUrl}`
        )
    );
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            success: false,
            error: err.message,
            details: err.details
        });
    }

    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            error: "Invalid JSON body"
        });
    }

    if (err?.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
        return res.status(400).json({
            success: false,
            error: "Referenced resource does not exist",
            details: err.message
        });
    }

    if (
        err?.code === "SQLITE_CONSTRAINT_UNIQUE" ||
        err?.code === "SQLITE_CONSTRAINT_PRIMARYKEY"
    ) {
        return res.status(409).json({
            success: false,
            error: "Resource already exists",
            details: err.message
        });
    }

    if (
        err?.code === "SQLITE_CONSTRAINT_CHECK" ||
        err?.code === "SQLITE_CONSTRAINT_NOTNULL"
    ) {
        return res.status(400).json({
            success: false,
            error: "Invalid or missing database value",
            details: err.message
        });
    }

    console.error(err);

    return res.status(500).json({
        success: false,
        error: "Internal server error"
    });
}
