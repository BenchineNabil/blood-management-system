
const requestsService = require("../services/requests.service");
const ApiError = require("../utils/ApiError");
const { parseNumericId } = require("../utils/ids");

function getId(value) {
    const id = parseNumericId(value, "RQ");

    if (!id) {
        throw new ApiError("Invalid request number", 400);
    }

    return id;
}

function getAllRequests(req, res, next) {
    try {
        const result = requestsService.getAllRequests({
            search: req.query.search || "",
            status: req.query.status || "ALL",
            page: req.query.page,
            limit: req.query.limit
        });

        res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
}

function getRequestByNumber(req, res, next) {
    try {
        const request = requestsService.getRequestDetails(
            getId(req.params.requestNumber)
        );

        res.status(200).json({
            success: true,
            data: request
        });
    } catch (error) {
        next(error);
    }
}

function createRequest(req, res, next) {
    try {
        const request = requestsService.createRequest(req.body);

        res.status(201).json({
            success: true,
            message: "Blood request created successfully",
            data: request
        });
    } catch (error) {
        next(error);
    }
}

function updateRequest(req, res, next) {
    try {
        const request = requestsService.updateRequest(
            getId(req.params.requestNumber),
            req.body
        );

        res.status(200).json({
            success: true,
            message: "Blood request updated successfully",
            data: request
        });
    } catch (error) {
        next(error);
    }
}

function assignUnits(req, res, next) {
    try {
        const request = requestsService.assignUnits(
            getId(req.params.requestNumber),
            req.body.unitIds
        );

        res.status(200).json({
            success: true,
            message: "Blood bags assigned successfully",
            data: request
        });
    } catch (error) {
        next(error);
    }
}

function issueRequest(req, res, next) {
    try {
        const request = requestsService.issueRequest(
            getId(req.params.requestNumber)
        );

        res.status(200).json({
            success: true,
            message: "Blood bags issued successfully",
            data: request
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getAllRequests,
    getRequestByNumber,
    createRequest,
    updateRequest,
    assignUnits,
    issueRequest
};
