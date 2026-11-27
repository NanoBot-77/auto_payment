import { NextFunction, Request, Response } from "express"
import mongoose from "mongoose"
import asyncHandler from "../utils/asyncHandler"
import Transaction from "../models/transaction.model"
import ApiResponse from "../utils/ApiResponse"
import ErrorResponse from "../utils/errorResponse"
import { uploadFileToAzure } from "../utils/uploadFile"

const parseFormData = (body: any) => {
    const parsedData = { ...body };
    for (const key in parsedData) {
        if (typeof parsedData[key] === 'string') {
            try {
                const parsed = JSON.parse(parsedData[key]);
                if (parsed !== null && typeof parsed === 'object') {
                    parsedData[key] = parsed;
                }
            } catch (e) {
                // Ignore, leave as string
            }
        }
    }
    return parsedData;
}

class TransactionController {
    static getAllTransactions = asyncHandler(
        async(req:Request, res:Response, next:NextFunction) => {
            const allTransactions = await Transaction.find({isDeleted: false})
            res.status(200).json(new ApiResponse(200, allTransactions))
        }
    )

    static getTransaction = asyncHandler(
        async(req:Request, res:Response, next:NextFunction) => {
            const { transactionId } = req.params
            const query = mongoose.isValidObjectId(transactionId)
                ? { $or: [{ _id: transactionId }, { id: transactionId }] }
                : { id: transactionId };
                
            const transaction = await Transaction.findOne({ ...query, isDeleted: false })
            if (!transaction) {
                return next(new ErrorResponse("Transaction not found", 404))
            }
            res.status(200).json(new ApiResponse(200, transaction))
        }
    )

    static createTransaction = asyncHandler(
        async(req:Request, res:Response, next:NextFunction) => {
            const data = parseFormData(req.body); 
            delete data._id;

            const newTransaction = await Transaction.create(data)
            res.status(201).json(new ApiResponse(200, newTransaction, "Transaction Created Successfully"))
        }
    )

    static updateTransaction = asyncHandler(
        async(req:Request, res:Response, next:NextFunction) => {
            const { transactionId } = req.params
            const data = parseFormData(req.body);

            // Strip immutable & auto-managed fields so MongoDB does not throw immutable field error
            delete data._id;
            delete data.createdAt;
            delete data.updatedAt;
            delete data.__v;

            const query = mongoose.isValidObjectId(transactionId)
                ? { $or: [{ _id: transactionId }, { id: transactionId }] }
                : { id: transactionId };
            
            const updatedTransaction = await Transaction.findOneAndUpdate(
                query, 
                { $set: data }, 
                { new: true }
            )
            if(!updatedTransaction){
                return next(new ErrorResponse("Transaction was not updated", 400))
            }
            res.status(200).json(new ApiResponse(200, updatedTransaction, "Transaction Updated Successfully"))
        }
    )

    static deleteTransaction = asyncHandler(
        async(req:Request, res:Response, next:NextFunction) => {
            const { transactionId } = req.params
            
            const query = mongoose.isValidObjectId(transactionId)
                ? { $or: [{ _id: transactionId }, { id: transactionId }] }
                : { id: transactionId };
                
            const transaction = await Transaction.findOneAndUpdate(
                { ...query, isDeleted: false },
                { $set: { isDeleted: true } },
                { new: true }
            );
            if(!transaction){
                return next(new ErrorResponse("Transaction not found", 404))
            }
            res.status(200).json(new ApiResponse(200, {}, "Transaction Deleted Successfully"))
        }
    )

    static bulkDelete = asyncHandler(
        async (req: Request, res: Response, next: NextFunction) => {
            const { ids } = req.body;
            if (!Array.isArray(ids) || ids.length === 0) {
                return next(new ErrorResponse("No transaction IDs provided", 400));
            }
            const validObjectIds = ids.filter(id => mongoose.isValidObjectId(id));
            await Transaction.updateMany(
                {
                    $or: [
                        { _id: { $in: validObjectIds } },
                        { id: { $in: ids } }
                    ],
                    isDeleted: false
                },
                { $set: { isDeleted: true } }
            );
            res.status(200).json(new ApiResponse(200, { count: ids.length }, `${ids.length} transactions deleted successfully`));
        }
    )
}

export default TransactionController
