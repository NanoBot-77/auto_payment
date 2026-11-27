import mongoose, { Types } from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
    },
    phone : {
      type: String,
      required: true,
    },
    address: {
      type: String,
    },
    isDeleted : {
      type : Boolean,
      default : false
    }
  },
  {
    timestamps: true,
  }
);

const Customer = mongoose.model("Customer", customerSchema);
export default Customer;
