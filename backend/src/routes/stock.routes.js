
const express = require("express");
const controller = require("../controllers/stock.controller");

const router = express.Router();

router.get("/summary", controller.getStockSummary);
router.get("/", controller.getAllStock);
router.get("/:unitNumber", controller.getStockByNumber);

router.post("/", controller.createStockUnit);
router.patch("/:unitNumber/status", controller.updateStockStatus);

module.exports = router;
