import express from "express"
import TransactionController from "../controllers/transaction.controller"

const router = express.Router()

router.post('/transactions/bulk-delete', TransactionController.bulkDelete)

router.route('/transactions')
    .get(TransactionController.getAllTransactions)
    .post(TransactionController.createTransaction)

router.route('/transactions/:transactionId')
    .get(TransactionController.getTransaction)
    .put(TransactionController.updateTransaction)
    .delete(TransactionController.deleteTransaction)

export default router
