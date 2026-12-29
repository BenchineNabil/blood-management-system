
const db = require("../config/db");
const ApiError = require("../utils/ApiError");
const { formatRequestId, formatBloodBagId } = require("../utils/ids");

function formatRequest(request) {
    if (!request) return null;

    return {
        ...request,
        requestNumber: formatRequestId(request.request_id)
    };
}

function getRequestRow(requestId) {
    return db.prepare(`
        SELECT *
        FROM blood_requests
        WHERE request_id = ?
    `).get(requestId);
}

function getRequestDetails(requestId) {
    const request = getRequestRow(requestId);

    if (!request) {
        throw new ApiError("Blood request not found", 404);
    }

    const assignedUnits = db.prepare(`
        SELECT
            bu.unit_id,
            bu.blood_type,
            bu.collection_date,
            bu.expiration_date,
            bu.volume_ml,
            bu.status,
            bu.storage_location,
            bru.assigned_at,
            bru.issued_at
        FROM blood_request_units bru
        JOIN blood_units bu ON bu.unit_id = bru.unit_id
        WHERE bru.request_id = ?
        ORDER BY bru.assigned_at DESC
    `).all(requestId);

    return {
        ...formatRequest(request),
        assignedUnits: assignedUnits.map(unit => ({
            ...unit,
            bagId: formatBloodBagId(unit.unit_id, unit.collection_date),
            status: unit.status === "USED" ? "ISSUED" : unit.status
        }))
    };
}

function getAllRequests(options = {}) {
    const page = Math.max(1, Number(options.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (options.status && options.status !== "ALL") {
        conditions.push("r.status = ?");
        params.push(options.status.toUpperCase());
    }

    if (options.search) {
        conditions.push(`(
            r.patient_name LIKE ?
            OR r.patient_number LIKE ?
            OR r.department LIKE ?
            OR CAST(r.request_id AS TEXT) LIKE ?
        )`);

        const search = `%${options.search.trim()}%`;
        params.push(search, search, search, search);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const total = db.prepare(`
        SELECT COUNT(*) AS total
        FROM blood_requests r
        ${where}
    `).get(...params).total;

    const requests = db.prepare(`
        SELECT
            r.*,
            (
                SELECT COUNT(*)
                FROM blood_request_units bru
                WHERE bru.request_id = r.request_id
            ) AS assigned_units
        FROM blood_requests r
        ${where}
        ORDER BY
            CASE r.urgency
                WHEN 'CRITICAL' THEN 1
                WHEN 'URGENT' THEN 2
                ELSE 3
            END,
            r.required_by ASC
        LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
        data: requests.map(formatRequest),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

function createRequest(data) {
    const result = db.prepare(`
        INSERT INTO blood_requests (
            patient_name,
            patient_number,
            patient_date_of_birth,
            department,
            blood_type,
            units_requested,
            urgency,
            required_by,
            clinical_note
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        data.patient_name,
        data.patient_number || null,
        data.patient_date_of_birth || null,
        data.department,
        data.blood_type,
        data.units_requested,
        data.urgency || "ROUTINE",
        data.required_by,
        data.clinical_note || null
    );

    return getRequestDetails(Number(result.lastInsertRowid));
}

function updateRequest(requestId, data) {
    const request = getRequestRow(requestId);

    if (!request) {
        throw new ApiError("Blood request not found", 404);
    }

    if (request.status !== "PENDING") {
        throw new ApiError("Only pending requests can be edited", 409);
    }

    db.prepare(`
        UPDATE blood_requests
        SET
            patient_name = ?,
            patient_number = ?,
            patient_date_of_birth = ?,
            department = ?,
            blood_type = ?,
            units_requested = ?,
            urgency = ?,
            required_by = ?,
            clinical_note = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE request_id = ?
    `).run(
        data.patient_name,
        data.patient_number || null,
        data.patient_date_of_birth || null,
        data.department,
        data.blood_type,
        data.units_requested,
        data.urgency || "ROUTINE",
        data.required_by,
        data.clinical_note || null,
        requestId
    );

    return getRequestDetails(requestId);
}

const assignUnitsTransaction = db.transaction((requestId, unitIds) => {
    const request = getRequestRow(requestId);

    if (!request) {
        throw new ApiError("Blood request not found", 404);
    }

    if (request.status !== "PENDING" && request.status !== "ASSIGNED") {
        throw new ApiError("This request cannot receive more bags", 409);
    }

    const existing = db.prepare(`
        SELECT unit_id
        FROM blood_request_units
        WHERE request_id = ?
    `).all(requestId).map(row => row.unit_id);

    const newUnitIds = [...new Set(unitIds.map(Number))]
        .filter(id => !existing.includes(id));

    const totalAfterAssignment = existing.length + newUnitIds.length;

    if (totalAfterAssignment > request.units_requested) {
        throw new ApiError("Assigned bags exceed the requested quantity", 400);
    }

    const getUnit = db.prepare(`
        SELECT *
        FROM blood_units
        WHERE unit_id = ?
    `);

    const insertAssignment = db.prepare(`
        INSERT INTO blood_request_units (request_id, unit_id)
        VALUES (?, ?)
    `);

    const reserveUnit = db.prepare(`
        UPDATE blood_units
        SET status = 'RESERVED'
        WHERE unit_id = ? AND status = 'AVAILABLE'
    `);

    for (const unitId of newUnitIds) {
        const unit = getUnit.get(unitId);

        if (!unit) {
            throw new ApiError(`Blood bag ${unitId} does not exist`, 404);
        }

        if (unit.status !== "AVAILABLE") {
            throw new ApiError(`Blood bag ${unitId} is not available`, 409);
        }

        if (unit.blood_type !== request.blood_type) {
            throw new ApiError(`Blood bag ${unitId} has an incompatible blood type`, 400);
        }

        if (new Date(`${unit.expiration_date}T23:59:59`) < new Date()) {
            throw new ApiError(`Blood bag ${unitId} has expired`, 400);
        }

        insertAssignment.run(requestId, unitId);

        const result = reserveUnit.run(unitId);

        if (result.changes !== 1) {
            throw new ApiError(`Blood bag ${unitId} is no longer available`, 409);
        }
    }

    const count = db.prepare(`
        SELECT COUNT(*) AS total
        FROM blood_request_units
        WHERE request_id = ?
    `).get(requestId).total;

    db.prepare(`
        UPDATE blood_requests
        SET status = 'ASSIGNED', updated_at = CURRENT_TIMESTAMP
        WHERE request_id = ?
    `).run(requestId);

    return count;
});

function assignUnits(requestId, unitIds) {
    if (!Array.isArray(unitIds) || unitIds.length === 0) {
        throw new ApiError("Provide at least one blood bag ID", 400);
    }

    assignUnitsTransaction(requestId, unitIds);

    return getRequestDetails(requestId);
}

const issueRequestTransaction = db.transaction((requestId) => {
    const request = getRequestRow(requestId);

    if (!request) {
        throw new ApiError("Blood request not found", 404);
    }

    if (request.status !== "ASSIGNED") {
        throw new ApiError("Only assigned requests can be issued", 409);
    }

    const assigned = db.prepare(`
        SELECT bu.unit_id, bu.status
        FROM blood_request_units bru
        JOIN blood_units bu ON bu.unit_id = bru.unit_id
        WHERE bru.request_id = ?
          AND bru.issued_at IS NULL
    `).all(requestId);

    if (assigned.length !== request.units_requested) {
        throw new ApiError("Assign all requested bags before issuing", 409);
    }

    const updateUnit = db.prepare(`
        UPDATE blood_units
        SET status = 'USED'
        WHERE unit_id = ? AND status = 'RESERVED'
    `);

    const addMovement = db.prepare(`
        INSERT INTO blood_unit_movements (
            unit_id,
            movement_type,
            destination,
            reason
        )
        VALUES (?, 'USED', ?, ?)
    `);

    const markIssued = db.prepare(`
        UPDATE blood_request_units
        SET issued_at = CURRENT_TIMESTAMP
        WHERE request_id = ? AND unit_id = ?
    `);

    for (const unit of assigned) {
        const result = updateUnit.run(unit.unit_id);

        if (result.changes !== 1) {
            throw new ApiError("A reserved blood bag is no longer available", 409);
        }

        addMovement.run(request.department, "Issued for blood request " + requestId);
        markIssued.run(requestId, unit.unit_id);
    }

    db.prepare(`
        UPDATE blood_requests
        SET status = 'ISSUED', updated_at = CURRENT_TIMESTAMP
        WHERE request_id = ?
    `).run(requestId);
});

function issueRequest(requestId) {
    issueRequestTransaction(requestId);
    return getRequestDetails(requestId);
}

module.exports = {
    getAllRequests,
    getRequestDetails,
    createRequest,
    updateRequest,
    assignUnits,
    issueRequest
};
