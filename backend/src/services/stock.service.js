
const db = require("../config/db");
const ApiError = require("../utils/ApiError");
const { formatBloodBagId } = require("../utils/ids");

function updateExpiredUnits() {
    db.prepare(`
        UPDATE blood_units
        SET status = 'EXPIRED'
        WHERE expiration_date < date('now')
          AND status IN ('AVAILABLE', 'RESERVED')
    `).run();

    db.prepare(`
        INSERT INTO blood_unit_movements (
            unit_id,
            movement_type,
            reason
        )
        SELECT
            unit_id,
            'EXPIRED',
            'Blood bag expiration date reached'
        FROM blood_units
        WHERE status = 'EXPIRED'
          AND NOT EXISTS (
              SELECT 1
              FROM blood_unit_movements m
              WHERE m.unit_id = blood_units.unit_id
                AND m.movement_type = 'EXPIRED'
          )
    `).run();
}

function displayStatus(status) {
    return status === "USED" ? "ISSUED" : status;
}

function formatUnit(unit) {
    if (!unit) return null;

    return {
        ...unit,
        bagId: formatBloodBagId(unit.unit_id, unit.collection_date),
        donationNumber: unit.donation_id
            ? `DN-${String(unit.donation_id).padStart(6, "0")}`
            : null,
        status: displayStatus(unit.status),
        daysLeft: unit.days_left === null || unit.days_left === undefined
            ? null
            : Number(unit.days_left)
    };
}

function getStockSummary() {
    updateExpiredUnits();

    const summary = db.prepare(`
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available,
            SUM(CASE WHEN status = 'RESERVED' THEN 1 ELSE 0 END) AS reserved,
            SUM(CASE WHEN status = 'USED' THEN 1 ELSE 0 END) AS issued,
            SUM(CASE
                WHEN status = 'AVAILABLE'
                 AND expiration_date >= date('now')
                 AND expiration_date <= date('now', '+7 days')
                THEN 1 ELSE 0
            END) AS expiring_soon
        FROM blood_units
    `).get();

    return {
        total: summary.total || 0,
        available: summary.available || 0,
        reserved: summary.reserved || 0,
        issued: summary.issued || 0,
        expiringSoon: summary.expiring_soon || 0
    };
}

function getAllStock(options = {}) {
    updateExpiredUnits();

    const page = Math.max(1, Number(options.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (options.search) {
        const search = `%${options.search.trim()}%`;

        conditions.push(`(
            CAST(bu.unit_id AS TEXT) LIKE ?
            OR CAST(bu.donation_id AS TEXT) LIKE ?
        )`);

        params.push(search, search);
    }

    if (options.bloodType) {
        conditions.push("bu.blood_type = ?");
        params.push(options.bloodType);
    }

    if (options.status) {
        const status = options.status.toUpperCase() === "ISSUED"
            ? "USED"
            : options.status.toUpperCase();

        conditions.push("bu.status = ?");
        params.push(status);
    }

    if (options.dateFrom) {
        conditions.push("bu.collection_date >= ?");
        params.push(options.dateFrom);
    }

    if (options.dateTo) {
        conditions.push("bu.collection_date <= ?");
        params.push(options.dateTo);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const total = db.prepare(`
        SELECT COUNT(*) AS total
        FROM blood_units bu
        ${where}
    `).get(...params).total;

    const units = db.prepare(`
        SELECT
            bu.*,
            CAST(julianday(bu.expiration_date) - julianday(date('now')) AS INTEGER)
                AS days_left
        FROM blood_units bu
        ${where}
        ORDER BY bu.expiration_date ASC, bu.unit_id DESC
        LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
        data: units.map(formatUnit),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

function getStockByNumber(unitId) {
    updateExpiredUnits();

    const unit = db.prepare(`
        SELECT
            bu.*,
            CAST(julianday(bu.expiration_date) - julianday(date('now')) AS INTEGER)
                AS days_left
        FROM blood_units bu
        WHERE bu.unit_id = ?
    `).get(unitId);

    if (!unit) {
        throw new ApiError("Blood bag not found", 404);
    }

    const movements = db.prepare(`
        SELECT
            m.*,
            u.full_name AS actor_name
        FROM blood_unit_movements m
        LEFT JOIN users u ON u.user_id = m.actor_user_id
        WHERE m.unit_id = ?
        ORDER BY m.movement_date DESC, m.movement_id DESC
    `).all(unitId);

    const donation = unit.donation_id
        ? db.prepare(`
            SELECT donation_id, donor_id, donation_date
            FROM donations
            WHERE donation_id = ?
        `).get(unit.donation_id)
        : null;

    return {
        ...formatUnit(unit),
        donation,
        activity: movements
    };
}

function createStockUnit(data) {
    const result = db.prepare(`
        INSERT INTO blood_units (
            blood_type,
            collection_date,
            expiration_date,
            volume_ml,
            status,
            donation_id,
            storage_location
        )
        VALUES (?, ?, ?, ?, 'AVAILABLE', ?, ?)
    `).run(
        data.blood_type,
        data.collection_date,
        data.expiration_date,
        data.volume_ml || null,
        data.donation_id || null,
        data.storage_location || null
    );

    const unitId = Number(result.lastInsertRowid);

    db.prepare(`
        INSERT INTO blood_unit_movements (
            unit_id,
            movement_type,
            reason
        )
        VALUES (?, 'USED', 'Added to stock')
    `).run(unitId);

    return getStockByNumber(unitId);
}

function updateStockStatus(unitId, data) {
    const unit = db.prepare(`
        SELECT *
        FROM blood_units
        WHERE unit_id = ?
    `).get(unitId);

    if (!unit) {
        throw new ApiError("Blood bag not found", 404);
    }

    const allowedStatuses = ["DISCARDED", "EXPIRED"];

    if (!allowedStatuses.includes(data.status)) {
        throw new ApiError("Invalid stock status change", 400);
    }

    if (unit.status === "USED" || unit.status === "DISCARDED") {
        throw new ApiError("This blood bag cannot change status", 409);
    }

    const result = db.prepare(`
        UPDATE blood_units
        SET status = ?
        WHERE unit_id = ?
    `).run(data.status, unitId);

    if (result.changes) {
        db.prepare(`
            INSERT INTO blood_unit_movements (
                unit_id,
                movement_type,
                destination,
                reason
            )
            VALUES (?, ?, ?, ?)
        `).run(
            unitId,
            data.status,
            data.destination || null,
            data.reason || null
        );
    }

    return getStockByNumber(unitId);
}

module.exports = {
    getStockSummary,
    getAllStock,
    getStockByNumber,
    createStockUnit,
    updateStockStatus
};
