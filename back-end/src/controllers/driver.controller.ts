import { NextFunction, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import User from "../models/user.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";

class DriverController {
    static getAllDrivers = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const allDrivers = await User.find({ isDeleted: false, role: "Driver" });
            res.status(200).json(new ApiResponse(200, allDrivers));
        }
    );

    static getDriver = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { driverId } = req.params;
            const driver = await User.findOne({ _id: driverId, isDeleted: false, role: "Driver" });
            if (!driver) {
                return next(new ErrorResponse("Driver not found", 404));
            }
            res.status(200).json(new ApiResponse(200, driver));
        }
    );

    static createDriver = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const data = req.body;
            // Add role to new driver data and generate random password if not provided
            data.role = "Driver";
            if (!data.password) {
                data.password = data.phone; // default password
            }
            if (!data.email) {
                data.email = `${Date.now()}@driver.azerotech.com`; // default unique email if none provided
            }
            const newDriver = await User.create(data);
            res.status(201).json(new ApiResponse(200, newDriver, "Driver Created Successfully"));
        }
    );

    static updateDriver = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { driverId } = req.params;
            const data = req.body;
            
            const driver = await User.findOne({ _id: driverId, role: "Driver" });
            if (!driver) {
                return next(new ErrorResponse("Driver was not updated", 400));
            }
            
            Object.assign(driver, data);
            const updatedDriver = await driver.save();
            
            res.status(200).json(new ApiResponse(200, updatedDriver, "Driver Updated Successfully"));
        }
    );

    static deleteDriver = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { driverId } = req.params;
            const driver = await User.findOne({ _id: driverId, role: "Driver" });
            if (!driver) {
                return next(new ErrorResponse("Driver not found", 404));
            }
            driver.isDeleted = true;
            await driver.save();
            res.status(200).json(new ApiResponse(200, {}, "Driver Deleted Successfully"));
        }
    );
}

export default DriverController;
