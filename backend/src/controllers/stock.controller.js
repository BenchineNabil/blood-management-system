
const stockService = require("../services/stock.service");
const ApiError = require("../utils/ApiError");
const { parseNumericId } = require("../utils/ids");

function getId(value) {
    const id = parseNumericId(value, "BG");

    if (!id) {
        throw new ApiError("Invalid blood bag number", 400);
    }

    return id;
}

function getStockSummary(req, res, next) {
    try {
        const summary = stockService.getStockSummary();

        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        next(error);
    }
}

function getAllStock(req, res, next) {
    try {
        const result = stockService.getAllStock({
            search: req.query.search || "",
            bloodType: req.query.bloodType,
            status: req.query.status,
            dateFrom: req.query.dateFrom,
            dateTo: req.query.dateTo,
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

function getStockByNumber(req, res, next) {
    try {
        const unit = stockService.getStockByNumber(
            getId(req.params.unitNumber)
        );

        res.status(200).json({
            success: true,
            data: unit
        });
    } catch (error) {
        next(error);
    }
}

function createStockUnit(req, res, next) {
    try {
        const unit = stockService.createStockUnit(req.body);

        res.status(201).json({
            success: true,
            message: "Blood bag added to stock successfully",
            data: unit
        });
    } catch (error) {
        next(error);
    }
}

function updateStockStatus(req, res, next) {
    try {
        const unit = stockService.updateStockStatus(
            getId(req.params.unitNumber),
            req.body
        );

        res.status(200).json({
            success: true,
            message: "Blood bag status updated successfully",
            data: unit
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getStockSummary,
    getAllStock,
    getStockByNumber,
    createStockUnit,
    updateStockStatus
};
