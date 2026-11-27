import express from "express"
import CustomerController from "../controllers/customer.controller"
import upload from "../middlewares/upload"

const router = express.Router()

const images = [{
    name: 'gstCopy', maxCount: 1
  }, {
    name: 'shopPhoto', maxCount: 1
  }]

router.route('/customers')
    .get(CustomerController.getAllCustomers)
    .post(upload.fields(images),CustomerController.createCustomer)

router.route('/customers/:customerId')
    .get(CustomerController.getCustomer)
    .put(upload.fields(images),CustomerController.updateCustomer)
    .delete(CustomerController.deleteCustomer)

export default router