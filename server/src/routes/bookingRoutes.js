import express from "express";
import { getShowtimeSeats, createBooking } from "../controllers/bookingController.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/seats/:showtimeId", getShowtimeSeats);
router.post("/", verifyToken, createBooking);

export default router;