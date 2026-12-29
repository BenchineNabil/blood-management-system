
const express = require("express");
const controller = require("../controllers/requests.controller");

const router = express.Router();

router.get("/", controller.getAllRequests);
router.get("/:requestNumber", controller.getRequestByNumber);

router.post("/", controller.createRequest);
router.put("/:requestNumber", controller.updateRequest);

router.post("/:requestNumber/assign", controller.assignUnits);
router.post("/:requestNumber/issue", controller.issueRequest);

module.exports = router;
