import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import customersRouter from "./customers";
import suppliersRouter from "./suppliers";
import billsRouter from "./bills";
import purchasesRouter from "./purchases";
import ordersRouter from "./orders";
import employeesRouter from "./employees";
import expensesRouter from "./expenses";
import reportsRouter from "./reports";
import settingsRouter from "./settings";
import repaymentsRouter from "./repayments";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(customersRouter);
router.use(suppliersRouter);
router.use(billsRouter);
router.use(purchasesRouter);
router.use(ordersRouter);
router.use(employeesRouter);
router.use(expensesRouter);
router.use(reportsRouter);
router.use(settingsRouter);
router.use(repaymentsRouter);

export default router;
