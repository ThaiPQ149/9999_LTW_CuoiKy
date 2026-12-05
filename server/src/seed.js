import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Movie from "./models/Movie.js";
import Room from "./models/Room.js";
import Showtime from "./models/ShowTime.js";
import Booking from "./models/Booking.js";

const seed = async () => {
    await mongoose.connect(process.env.MONGO_URI);

    await Promise.all([
        User.deleteMany(),
        Movie.deleteMany(),
        Room.deleteMany(),
        Showtime.deleteMany(),
        Booking.deleteMany()
    ]);
    await Booking.syncIndexes();

    const password = await bcrypt.hash("123456", 10);
    await User.create([
        { name: "Admin", email: "admin@example.com", password, role: "admin" },
        { name: "Thành viên A", email: "user@example.com", password, role: "user" }
    ]);

    const movies = await Movie.create([
    {
      title: "Dune: Hành Tinh Cát - Phần Hai",
      genre: ["Khoa học viễn tưởng", "Phiêu lưu", "Hành động"],
      duration: 166,
      status: "now_showing",
      releaseDate: new Date("2026-11-15"),
      description: "Paul Atreides hợp nhất với Chani và người Fremen để trả thù những kẻ đã hủy hoại gia tộc mình.",
      poster: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
      trailer: "https://www.youtube.com/watch?v=Way9Dexny3w"
    },
    {
      title: "Inside Out 2: Những Mảnh Ghép Cảm Xúc 2",
      genre: ["Hoạt hình", "Gia đình", "Hài hước"],
      duration: 96,
      status: "now_showing",
      releaseDate: new Date("2026-11-20"),
      description: "Khi Riley bước vào tuổi thiếu niên, trụ sở cảm xúc bất ngờ đón nhận thêm những thành viên mới đầy hỗn loạn.",
      poster: "https://image.tmdb.org/t/p/w500/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
      trailer: "https://www.youtube.com/watch?v=LEjhY15eCx0"
    },
    {
      title: "Deadpool & Wolverine",
      genre: ["Hành động", "Hài hước", "Siêu anh hùng"],
      duration: 128,
      status: "now_showing",
      releaseDate: new Date("2026-11-28"),
      description: "Wade Wilson hợp tác bất đắc dĩ cùng Wolverine trong một nhiệm vụ thay đổi lịch sử đa vũ trụ.",
      poster: "https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
      trailer: "https://www.youtube.com/watch?v=73_1biulkYk"
    },
    {
      title: "Avatar: Lửa Và Tro Tàn",
      genre: ["Khoa học viễn tưởng", "Phiêu lưu", "Giả tưởng"],
      duration: 180,
      status: "coming_soon",
      releaseDate: new Date("2026-12-25"),
      description: "Gia đình Jake Sully đối mặt với một bộ tộc Na'vi mới đầy hiếu chiến sinh sống tại vùng núi lửa Pandora.",
      poster: "https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg",
      trailer: "https://www.youtube.com/watch?v=d9MyW72ELq0"
    }
    ]);

    const rooms = await Room.create([
        { name: "Phòng 1", totalRows: 8, seatsPerRow: 10, vipRows: ["E", "F"] },
        { name: "Phòng 2", totalRows: 6, seatsPerRow: 8, vipRows: ["D"] }
    ]);

    const nowShowing = movies.filter(({ status }) => status === "now_showing");
    const hours = [10, 14, 18, 21];
    const showtimes = [];

    for (let day = 1; day <= 3; day += 1) {
        hours.forEach((hour, index) => {
            const movie = nowShowing[(day + index) % nowShowing.length];
            const room = rooms[index % rooms.length];
            const startTime = new Date();
            startTime.setDate(startTime.getDate() + day);
            startTime.setHours(hour, 0, 0, 0);

            showtimes.push({
                movieId: movie._id,
                roomId: room._id,
                startTime,
                endTime: new Date(startTime.getTime() + movie.duration * 60000),
                normalPrice: 80000,
                vipPrice: 120000
            });
        });
    }
    await Showtime.create(showtimes);

    console.log("Seed xong. Tài khoản: admin@example.com / user@example.com, mật khẩu 123456");
    await mongoose.disconnect();
};

seed().catch((error) => {
    console.error(error);
    process.exit(1);
});