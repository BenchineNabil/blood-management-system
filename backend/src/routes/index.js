
import { Router } from "express";
import donationsRoutes from "./donations.routes.js";
import donorsRoutes from "./donors.routes.js";
import requestsRoutes from "./requests.routes.js";
import stockRoutes from "./stock.routes.js";

const router = Router();

router.use("/donations", donationsRoutes);
router.use("/donors", donorsRoutes);
router.use("/requests", requestsRoutes);
router.use("/stock", stockRoutes);

export default router;
