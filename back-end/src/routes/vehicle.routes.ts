import express from "express";
import VehicleController from "../controllers/vehicle.controller";

const router = express.Router();

router.route('/vehicles')
    .get(VehicleController.getAllVehicles)
    .post(VehicleController.createVehicle);

router.route('/vehicles/:vehicleId')
    .get(VehicleController.getVehicle)
    .put(VehicleController.updateVehicle)
    .delete(VehicleController.deleteVehicle);

export default router;
