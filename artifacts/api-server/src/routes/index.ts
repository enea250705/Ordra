import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ordraRouter from "./ordra";
import aiOrdraRouter from "./ai-ordra";

const router: IRouter = Router();

router.use(healthRouter);
router.use(ordraRouter);
router.use(aiOrdraRouter);

export default router;
