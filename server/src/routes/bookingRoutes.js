import express from "express";
import {
    getShowtimeSeats,
    createBooking,
    getMyBookings,
    cancelBooking
} from "../controllers/bookingController.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Chặng 1: Lấy trạng thái sơ đồ ghế theo suất chiếu
router.get("/seats/:showtimeId", getShowtimeSeats);

// Chặng 2: Đặt vé mới
router.post("/", verifyToken, createBooking);

// Chặng 3: Lịch sử đặt vé của tôi (phân trang) & Hủy vé
router.get("/my", verifyToken, getMyBookings);
router.patch("/:id/cancel", verifyToken, cancelBooking);

export default router;