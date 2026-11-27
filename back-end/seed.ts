import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./src/models/user.model";

dotenv.config();

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_DB!);
        console.log("Connected to DB for seeding");

        // Super Admin
        const superadminExists = await User.findOne({ email: "superadmin@azerotech.com" });
        if (!superadminExists) {
            await User.create({
                name: "Super Admin",
                email: "superadmin@azerotech.com",
                password: "superadmin@123",
                role: "Super Admin",
                phone: "+91 98765 43210",
                merchantId: "MID-SUPER-01"
            });
            console.log("Super Admin created.");
        } else {
            console.log("Super Admin already exists.");
        }

        // Test Driver
        const driverExists = await User.findOne({ email: "driver@azerotech.com" });
        if (!driverExists) {
            await User.create({
                name: "Test Driver",
                email: "driver@azerotech.com",
                password: "driver@123",
                role: "Driver",
                phone: "+91 98765 43211",
                merchantId: "MID-DRIVER-02"
            });
            console.log("Test Driver created.");
        } else {
            console.log("Test Driver already exists.");
        }

        console.log("Seeding complete.");
        process.exit(0);
    } catch (err) {
        console.error("Seeding failed", err);
        process.exit(1);
    }
};

seed();
