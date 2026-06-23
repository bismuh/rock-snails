import { Router, type IRouter } from "express";
import healthRouter from "./health";
import playerRouter from "./player";
import snailsRouter from "./snails";
import gachaRouter from "./gacha";
import breedRouter from "./breed";
import catalogRouter from "./catalog";
import marketplaceRouter from "./marketplace";

const router: IRouter = Router();

router.use(healthRouter);
router.use(playerRouter);
router.use(snailsRouter);
router.use(gachaRouter);
router.use(breedRouter);
router.use(catalogRouter);
router.use(marketplaceRouter);

export default router;
