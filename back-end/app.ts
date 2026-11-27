import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import mongoose from "mongoose";
import cron from "node-cron";
import { pageNotFound } from "./src/middlewares/pageNotFound";
import cookieParser from "cookie-parser";
import errorHandler from "./src/middlewares/errorHandler";
import customerRoutes from "./src/routes/customer.routes";
import transactionRoutes from "./src/routes/transaction.routes";
import driverRoutes from "./src/routes/driver.routes";
import vehicleRoutes from "./src/routes/vehicle.routes";
import authRoutes from "./src/routes/auth.routes";
import productRoutes from "./src/routes/product.routes";
import quotationRoutes from "./src/routes/quotation.routes";
import invoiceRoutes from "./src/routes/invoice.routes";
import companySettingsRoutes from "./src/routes/companySettings.routes";
import { apiKeyMiddleware } from "./src/middlewares/apiKey";

dotenv.config();
const app = express();

app.use(helmet());

const allowedOrigins = process.env.ALLOWED_ORIGINS!.split(",");

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/', apiKeyMiddleware)

app.use(
  "/api/v1",
  customerRoutes,
  transactionRoutes,
  driverRoutes,
  vehicleRoutes,
  authRoutes,
  productRoutes,
  quotationRoutes,
  invoiceRoutes,
  companySettingsRoutes
);

mongoose
  .connect(process.env.MONGO_DB!)
  .then(() => console.log("MongoDB connected successfully"))
  .catch(() => console.log("MongoDB connection failed"));

// cron.schedule("0 2 * * *", async () => {
//   // console.log("🕑 Running daily attendance job at 2:00 AM...");
//   await AttendanceController.createAttendance();
// });

app.use(pageNotFound);
app.use(errorHandler);
const PORT = process.env.PORT || 8080;
const server = app.listen(PORT, () =>
  console.log(`server run successfully http://localhost:${PORT}`)
);

server.on("error", (error: any) => {
  if (error.code === "EADDRINUSE") {
    console.error(`\n❌ Port ${PORT} is already in use by another process.\n`);
  } else {
    console.error("Server error:", error);
  }
});
