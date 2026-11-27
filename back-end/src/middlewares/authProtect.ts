import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import ErrorResponse from "../utils/errorResponse";
import asyncHandler from "../utils/asyncHandler";

interface DecodedToken {
  id: string;
  role: "super-admin"|"admin";
  iat: number;
  exp: number;
}

declare global {
    namespace Express {
      interface Request {
        user: { _id:string, designation:string, email:string, name:string }; 
      }
    }
}

// export const protect = asyncHandler(
//   async (req: Request, res: Response, next: NextFunction) => {
//     const token = req.cookies.token || req.headers['authorization']?.split(' ')[1];

//     if (!token) {
//       return next(
//         new ErrorResponse("Unauthorized Access", 401)
//       );
//     }
//     const decoded = jwt.verify(
//       token,
//       process.env.JWT_ACCESS_TOKEN_SECRET as string
//     ) as DecodedToken;

//     const user:any = await Employee.findById(decoded.id).select("-password");

//     if (!user) {
//       return next(new ErrorResponse("No auditor found with this ID", 404));
//     }

//     req.user = user;

//     next();
//   }
// );

// export const isSuperAdmin = (req: Request, res: Response, next: NextFunction) => {
//   if (req.user.role !== "super-admin") {
//     return next(new ErrorResponse("Access denied", 403));
//   }
//   next();
// };

// export const isAdmin = (req: Request, res: Response, next: NextFunction) => {
//   if (req.user.role !== "admin") {
//     return next(new ErrorResponse("Access denied", 403));
//   }
//   next();
// };

// export const isNotemployee = (req: Request, res: Response, next: NextFunction) => {
//   if (req.employee.role === "employee") {
//     return next(new ErrorResponse("Access denied", 403));
//   }
//   next();
// };