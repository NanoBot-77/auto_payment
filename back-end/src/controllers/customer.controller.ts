import { NextFunction, Request, Response } from "express"
import asyncHandler from "../utils/asyncHandler"
import { ICustomer } from "../types/interface"
import Customer from "../models/customer.model"
import ApiResponse from "../utils/ApiResponse"
import ErrorResponse from "../utils/errorResponse"
import { uploadFileToAzure } from "../utils/uploadFile"

class CustomerController {
    static getAllCustomers = asyncHandler(
        async(req:Request,res:Response,next:NextFunction)=>{
            const allCustomers = await Customer.find({isDeleted:false})
            res.status(200).json(new ApiResponse(200,allCustomers))
        }
    )

    static getCustomer = asyncHandler(
        async(req:Request,res:Response,next:NextFunction)=>{
            const {customerId} = req.params
            const customer = await Customer.findOne({_id:customerId,isDeleted:false})
            res.status(200).json(new ApiResponse(200,customer))
        }
    )

    static createCustomer = asyncHandler(
        async(req:Request,res:Response,next:NextFunction)=>{
            const data = req.body as ICustomer 

            const newCustomer = await Customer.create(data)
            res.status(201).json(new ApiResponse(200,{},"Customer Create Successfully"))
        }
    )
    static updateCustomer = asyncHandler(
        async(req:Request,res:Response,next:NextFunction)=>{
            const {customerId} = req.params
            const data = req.body as Partial<ICustomer> 

            const updatedCustomer = await Customer.findByIdAndUpdate(customerId,data)
            if(!updatedCustomer){
                return next(new ErrorResponse("Customer was not update",400))
            }
            res.status(200).json(new ApiResponse(200,{},"Customer Updated Successfully"))
        }
    )
    static deleteCustomer = asyncHandler(
        async(req:Request,res:Response,next:NextFunction)=>{
            const {customerId} = req.params
            const cusotmer = await Customer.findById(customerId)
            if(!cusotmer){
                return next(new ErrorResponse("Customer not found",404))
            }
            cusotmer.isDeleted = true
            await cusotmer.save()
            res.status(200).json(new ApiResponse(200,{},"Customer Deleted Successfully"))
        }
    )
}

export default CustomerController