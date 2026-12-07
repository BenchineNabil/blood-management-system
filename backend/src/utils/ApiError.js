
export default class ApiError extends Error {
    constructor(statusCode, message, details = null) {
        super(message);

        this.name = "ApiError";
        this.statusCode = statusCode;
        this.details = details;

        Object.setPrototypeOf(this, new.target.prototype);

        Error.captureStackTrace?.(this, this.constructor);
    }
}
