import { NextFunction, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import Vehicle from "../models/vehicle.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";

class VehicleController {
    static getAllVehicles = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const allVehicles = await Vehicle.find({ isDeleted: false });
            res.status(200).json(new ApiResponse(200, allVehicles));
        }
    );

    static getVehicle = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { vehicleId } = req.params;
            const vehicle = await Vehicle.findOne({ _id: vehicleId, isDeleted: false });
            if (!vehicle) {
                return next(new ErrorResponse("Vehicle not found", 404));
            }
            res.status(200).json(new ApiResponse(200, vehicle));
        }
    );

    static createVehicle = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const data = req.body;
            const newVehicle = await Vehicle.create(data);
            res.status(201).json(new ApiResponse(200, newVehicle, "Vehicle Created Successfully"));
        }
    );

    static updateVehicle = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { vehicleId } = req.params;
            const data = req.body;
            
            const updatedVehicle = await Vehicle.findByIdAndUpdate(vehicleId, data, { new: true });
            if (!updatedVehicle) {
                return next(new ErrorResponse("Vehicle was not updated", 400));
            }
            res.status(200).json(new ApiResponse(200, updatedVehicle, "Vehicle Updated Successfully"));
        }
    );

    static deleteVehicle = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { vehicleId } = req.params;
            const vehicle = await Vehicle.findById(vehicleId);
            if (!vehicle) {
                return next(new ErrorResponse("Vehicle not found", 404));
            }
            vehicle.isDeleted = true;
            await vehicle.save();
            res.status(200).json(new ApiResponse(200, {}, "Vehicle Deleted Successfully"));
        }
    );
}

export default VehicleController;
