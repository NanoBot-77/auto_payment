import { NextFunction, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import User from "../models/user.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";

class AuthController {
    static login = asyncHandler(
        async(req: Request, res: Response, next: NextFunction) => {
            const { email, password } = req.body;

            if (!email || !password) {
                return next(new ErrorResponse("Please provide email and password", 400));
            }

            const user = await User.findOne({ 
                $or: [{ email }, { phone: email }],
                isDeleted: false 
            });
            if (!user) {
                return next(new ErrorResponse("Invalid credentials", 401));
            }

            const isMatch = await (user as any).comparePassword(password);
            if (!isMatch) {
                return next(new ErrorResponse("Invalid credentials", 401));
            }

            // Since we're replacing mock users and they don't have JWT set up previously in the mock setup,
            // we'll just return the user object directly. If JWT is needed, it can be added here.
            // But we'll remove the password from the returned object for safety.
            const userResponse: any = user.toObject();
            delete userResponse.password;

            res.status(200).json(new ApiResponse(200, userResponse, "Login successful"));
        }
    );
}

export default AuthController;
