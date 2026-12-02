import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Showtime from "../models/ShowTime.js";

// GET /api/bookings/seats/:showtimeId (Chặng 1)
export const getShowtimeSeats = async (req, res) => {
    try {
        const { showtimeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(showtimeId)) {
            return res.status(400).json({ message: "Mã suất chiếu không hợp lệ" });
        }

        const showtime = await Showtime.findById(showtimeId)
            .populate("roomId", "name totalRows seatsPerRow vipRows")
            .populate("movieId", "title poster duration");

        if (!showtime) {
            return res.status(404).json({ message: "Không tìm thấy suất chiếu" });
        }

        const room = showtime.roomId;
        if (!room) {
            return res.status(404).json({ message: "Không tìm thấy phòng chiếu của suất chiếu này" });
        }

        const confirmedBookings = await Booking.find({
            showtimeId,
            status: "confirmed"
        }).select("seatKeys");

        const bookedSeatSet = new Set();
        confirmedBookings.forEach((booking) => {
            booking.seatKeys.forEach((key) => bookedSeatSet.add(key));
        });

        const seats = [];
        for (let r = 0; r < room.totalRows; r++) {
            const rowLetter = String.fromCharCode(65 + r);
            const isVipRow = room.vipRows.includes(rowLetter);

            for (let num = 1; num <= room.seatsPerRow; num++) {
                const seatKey = `${rowLetter}${num}`;
                seats.push({
                    seatKey,
                    row: rowLetter,
                    number: num,
                    type: isVipRow ? "vip" : "normal",
                    price: isVipRow ? showtime.vipPrice : showtime.normalPrice,
                    isBooked: bookedSeatSet.has(seatKey)
                });
            }
        }

        return res.status(200).json({
            showtime: {
                _id: showtime._id,
                movie: showtime.movieId,
                room: {
                    _id: room._id,
                    name: room.name,
                    totalRows: room.totalRows,
                    seatsPerRow: room.seatsPerRow,
                    vipRows: room.vipRows
                },
                startTime: showtime.startTime,
                endTime: showtime.endTime,
                normalPrice: showtime.normalPrice,
                vipPrice: showtime.vipPrice
            },
            seats
        });
    } catch (error) {
        console.error("Lỗi getShowtimeSeats:", error);
        return res.status(500).json({ message: "Lỗi hệ thống khi tải sơ đồ ghế" });
    }
};

// POST /api/bookings (Chặng 2)
export const createBooking = async (req, res) => {
    try {
        const userId = req.user._id;
        const { showtimeId, seats } = req.body;

        const errors = {};
        if (!showtimeId || !mongoose.Types.ObjectId.isValid(showtimeId)) {
            errors.showtimeId = "Vui lòng chọn suất chiếu hợp lệ";
        }
        if (!Array.isArray(seats) || seats.length < 1) {
            errors.seats = "Vui lòng chọn ít nhất 1 ghế";
        } else if (seats.length > 8) {
            errors.seats = "Mỗi lần đặt tối đa 8 ghế";
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({ message: "Dữ liệu đặt vé không hợp lệ", errors });
        }

        const showtime = await Showtime.findById(showtimeId).populate(
            "roomId",
            "totalRows seatsPerRow vipRows"
        );
        if (!showtime) {
            return res.status(404).json({ message: "Không tìm thấy suất chiếu" });
        }

        if (new Date(showtime.startTime) <= new Date()) {
            return res.status(400).json({ message: "Suất chiếu đã bắt đầu, không thể đặt vé" });
        }

        const room = showtime.roomId;
        const normalizedSeats = [];
        const requestedSeatKeys = [];
        const duplicateInRequest = new Set();
        let totalPrice = 0;

        for (const item of seats) {
            const row = String(item.row || "").trim().toUpperCase();
            const number = Number(item.number);
            const rowIndex = row.charCodeAt(0) - 65;

            if (
                row.length !== 1 ||
                rowIndex < 0 ||
                rowIndex >= room.totalRows ||
                !Number.isInteger(number) ||
                number < 1 ||
                number > room.seatsPerRow
            ) {
                return res.status(400).json({
                    message: "Ghế không tồn tại trong phòng chiếu",
                    errors: { seats: `Ghế ${row}${number} không hợp lệ` }
                });
            }

            const seatKey = `${row}${number}`;
            if (duplicateInRequest.has(seatKey)) {
                return res.status(400).json({
                    message: "Danh sách ghế chọn bị trùng lặp",
                    errors: { seats: `Ghế ${seatKey} bị chọn nhiều lần` }
                });
            }
            duplicateInRequest.add(seatKey);
            requestedSeatKeys.push(seatKey);

            const isVip = room.vipRows.includes(row);
            const price = isVip ? showtime.vipPrice : showtime.normalPrice;
            totalPrice += price;

            normalizedSeats.push({
                row,
                number,
                type: isVip ? "vip" : "normal",
                price
            });
        }

        const existingBooking = await Booking.findOne({
            showtimeId,
            status: "confirmed",
            seatKeys: { $in: requestedSeatKeys }
        }).select("seatKeys");

        if (existingBooking) {
            const takenSeats = existingBooking.seatKeys.filter((k) =>
                requestedSeatKeys.includes(k)
            );
            return res.status(409).json({
                message: `Ghế ${takenSeats.join(", ")} vừa có người đặt. Vui lòng chọn ghế khác!`
            });
        }

        const booking = await Booking.create({
            userId,
            showtimeId,
            seats: normalizedSeats,
            totalPrice,
            status: "confirmed"
        });

        return res.status(201).json({ booking });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Một hoặc nhiều ghế bạn chọn vừa có người khác đặt thành công!"
            });
        }
        console.error("Lỗi createBooking:", error);
        return res.status(500).json({ message: "Lỗi hệ thống khi đặt vé" });
    }
};

// GET /api/bookings/my?page=1&limit=10 (Chặng 3.1 - Lịch sử đặt vé có phân trang)
export const getMyBookings = async (req, res) => {
    try {
        const userId = req.user._id;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const skip = (page - 1) * limit;

        const filter = { userId };
        if (req.query.status && ["confirmed", "cancelled"].includes(req.query.status)) {
            filter.status = req.query.status;
        }

        const [bookings, total] = await Promise.all([
            Booking.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate({
                    path: "showtimeId",
                    select: "startTime endTime normalPrice vipPrice movieId roomId",
                    populate: [
                        { path: "movieId", select: "title poster duration" },
                        { path: "roomId", select: "name" }
                    ]
                }),
            Booking.countDocuments(filter)
        ]);

        const totalPages = Math.ceil(total / limit) || 1;

        return res.status(200).json({
            bookings,
            page,
            limit,
            total,
            totalPages
        });
    } catch (error) {
        console.error("Lỗi getMyBookings:", error);
        return res.status(500).json({ message: "Lỗi hệ thống khi tải lịch sử đặt vé" });
    }
};

// PATCH /api/bookings/:id/cancel (Chặng 3.2 - Hủy vé & nhả ghế)
export const cancelBooking = async (req, res) => {
    try {
        const userId = req.user._id;
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Mã đơn đặt vé không hợp lệ" });
        }

        const booking = await Booking.findById(id).populate("showtimeId", "startTime");
        if (!booking) {
            return res.status(404).json({ message: "Không tìm thấy đơn đặt vé" });
        }

        // Chỉ chủ đơn vé mới được phép hủy
        if (booking.userId.toString() !== userId.toString()) {
            return res.status(403).json({ message: "Bạn không có quyền hủy đơn vé này" });
        }

        if (booking.status === "cancelled") {
            return res.status(400).json({ message: "Đơn đặt vé này đã được hủy trước đó" });
        }

        // Kiểm tra điều kiện thời gian: phải hủy trước giờ chiếu ít nhất 2 tiếng
        if (booking.showtimeId && booking.showtimeId.startTime) {
            const cutoffMs = 2 * 60 * 60 * 1000;
            const timeUntilShow = new Date(booking.showtimeId.startTime).getTime() - Date.now();
            if (timeUntilShow <= cutoffMs) {
                return res.status(400).json({
                    message: "Chỉ có thể hủy vé trước giờ chiếu ít nhất 2 tiếng"
                });
            }
        }

        booking.status = "cancelled";
        await booking.save();

        return res.status(200).json({ booking });
    } catch (error) {
        console.error("Lỗi cancelBooking:", error);
        return res.status(500).json({ message: "Lỗi hệ thống khi hủy vé" });
    }
};