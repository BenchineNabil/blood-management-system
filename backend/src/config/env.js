
import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT || 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid PORT in environment variables");
}

export const env = {
    nodeEnv: process.env.NODE_ENV || "development",

    port,

    corsOrigin: process.env.CORS_ORIGIN || "*",

    jwtSecret: process.env.JWT_SECRET,

    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",

    dbPath: process.env.DB_PATH || "./data/hemocare.db"
};

if (!env.jwtSecret) {
    throw new Error("JWT_SECRET is missing from environment variables");
}
