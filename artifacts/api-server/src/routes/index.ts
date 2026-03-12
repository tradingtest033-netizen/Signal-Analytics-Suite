import { Router, type IRouter } from "express";
import healthRouter from "./health";
import marketsRouter from "./markets";
import signalsRouter from "./signals";
import dashboardRouter from "./dashboard";
import backtestRouter from "./backtest";
import performanceRouter from "./performance";
import derivRouter from "./deriv";

const router: IRouter = Router();

router.use(healthRouter);
router.use(marketsRouter);
router.use(signalsRouter);
router.use(dashboardRouter);
router.use(backtestRouter);
router.use(performanceRouter);
router.use(derivRouter);

export default router;
