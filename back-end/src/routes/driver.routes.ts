import express from "express";
import DriverController from "../controllers/driver.controller";

const router = express.Router();

router.route('/drivers')
    .get(DriverController.getAllDrivers)
    .post(DriverController.createDriver);

router.route('/drivers/:driverId')
    .get(DriverController.getDriver)
    .put(DriverController.updateDriver)
    .delete(DriverController.deleteDriver);

export default router;
