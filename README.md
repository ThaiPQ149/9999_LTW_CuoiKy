# 9999_LTW_CuoiKy: Đặt vé xem phim

Bài tập lớn cuối kỳ môn Lập trình Web
Đề 1. Khách vào xem phim và lịch chiếu, thành viên chọn ghế trên sơ đồ phòng rồi đặt vé, admin quản lý phim, phòng chiếu, suất chiếu và xem doanh thu. Không có thanh toán thật, đặt xong là vé ở trạng thái "đã xác nhận".

## Nhóm thực hiện

| Họ tên | MSSV | Phần phụ trách |
|---|---|---|
| Nguyễn Xuân Minh Ngọc | B25DCCC158 | Tài khoản, phim |
| Nguyễn Như Thuyết | B25DCCC206 | Đặt vé, lịch sử vé |
| Phạm Quốc Thái | B25DCCC212 | Phòng chiếu, suất chiếu, thống kê doanh thu, phần dùng chung |

## Công nghệ

- Client: React 19, Vite, React Router 7, Redux Toolkit, Context API, Axios, CSS
- Server: Node.js, Express 5, Mongoose 9, JWT, bcryptjs
- Cơ sở dữ liệu: MongoDB Atlas

## Cấu trúc thư mục
```
.
├── client/    giao diện (React + Vite)
├── server/    API (Express + MongoDB)
└── README.md
```

## Chạy thử trên máy

### 1. Cần cài sẵn

- Node.js từ bản 20.19 trở lên (gõ `node -v` để xem bản đang dùng)
- Git
- Một tài khoản MongoDB Atlas

### 2. Tải code
```
git clone https://github.com/ThaiPQ149/9999_LTW_CuoiKy.git
cd 9999_LTW_CuoiKy
```

### 3. Chuẩn bị MongoDB Atlas

Nếu chưa có cluster:
1. Vào Atlas, tạo một cluster miễn phí.
2. Mục Database Access: tạo một user với mật khẩu. Nên đặt mật khẩu chỉ gồm chữ và số cho đỡ phải mã hóa ký tự đặc biệt trong chuỗi kết nối.
3. Mục Network Access: thêm địa chỉ IP của máy bạn. Cho phép `0.0.0.0/0` (mọi địa chỉ), chỉ nên làm vậy khi chạy thử.
4. Bấm Connect, chọn Drivers, copy chuỗi kết nối dạng `mongodb+srv://...`. Thay `<password>` bằng mật khẩu thật và thêm tên database vào sau dấu `/` (ví dụ `/movietickets`).

### 4. Cấu hình server

Tạo file `.env` từ file mẫu rồi điền giá trị:
```
copy server\.env.example server\.env
```
(Trên macOS hoặc Linux dùng `cp server/.env.example server/.env`.)

Mở `server/.env` và điền:
```
PORT=5000
MONGO_URI=mongodb+srv://tenuser:matkhau@cluster0.xxxxx.mongodb.net/movietickets
JWT_SECRET=mot-chuoi-bat-ky-cang-dai-cang-tot
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

- `MONGO_URI`: chuỗi kết nối ở bước 3.
- `JWT_SECRET`: tự đặt, dùng để ký token đăng nhập. Để trống thì server trả lỗi 500 khi đăng nhập.
- `CLIENT_URL`: địa chỉ client sẽ gọi vào server. Phải trùng với địa chỉ Vite in ra khi chạy client, nếu không trình duyệt sẽ chặn (lỗi CORS).

Client không bắt buộc có file `.env`. Mặc định nó gọi `http://localhost:5000/api`. Chỉ khi server chạy chỗ khác mới cần tạo `client/.env` từ `client/.env.example` và sửa `VITE_API_URL`.

Không đưa file `.env` lên GitHub (đã nằm trong `.gitignore`).

### 5. Cài thư viện

```
cd server
npm install
cd ..\client
npm install
cd ..
```

### 6. Nạp dữ liệu mẫu (seed)
```
cd server
npm run seed
```

Lệnh này XÓA SẠCH toàn bộ dữ liệu trong database đang trỏ tới, rồi tạo lại:
- 2 tài khoản (xem phần tài khoản demo bên dưới)
- 4 phim (3 phim đang chiếu, 1 phim sắp chiếu)
- 2 phòng chiếu: Phòng 1 có 8 hàng x 10 ghế (hàng E, F là VIP), Phòng 2 có 6 hàng x 8 ghế (hàng D là VIP)
- 12 suất chiếu, gồm 4 suất mỗi ngày (10h, 14h, 18h, 21h) cho 3 ngày tiếp theo tính từ lúc chạy seed

Phim trong dữ liệu mẫu chưa có poster và trailer, muốn có thì đăng nhập admin vào mục quản lý phim để thêm hoặc sửa. Vì suất chiếu chỉ có 3 ngày, nếu để lâu mới mở web thì nên chạy seed lại hoặc đăng nhập admin tạo suất mới.

Nếu nhiều người dùng chung một database thì báo nhau trước khi chạy seed.

### 7. Chạy
Mở hai cửa sổ terminal.

Terminal thứ nhất, chạy server:
```
cd server
npm run dev
```
Thấy dòng `MongoDB connected successfully` và `Server running on port 5000` là được. (Muốn chạy không tự khởi động lại khi sửa code thì dùng `npm start`.)

Terminal thứ hai, chạy client:
```
cd client
npm run dev
```
Mở trình duyệt vào địa chỉ Vite in ra, thường là http://localhost:5173.

Nếu Vite báo cổng khác (ví dụ 5174, do 5173 đang bận) thì sửa `CLIENT_URL` trong `server/.env` cho khớp rồi chạy lại server.

## Tài khoản demo
Mật khẩu của tài khoản đều là `123456`.

| Vai trò | Email | Ghi chú |
|---|---|---|
| Khách | không cần đăng nhập | Chỉ xem phim và lịch chiếu |
| Thành viên | user@example.com | Đặt vé, xem lịch sử, hủy vé |
| Admin | admin@example.com | Vào được trang quản trị tại /admin |

Muốn thử với hai người cùng lúc thì tự đăng ký thêm một tài khoản thành viên ở trang Đăng ký.

## Mỗi vai trò làm được gì

Khách:
- Xem danh sách phim đang chiếu và sắp chiếu, tìm theo tên, lọc theo thể loại và ngày chiếu
- Xem chi tiết phim: trailer, thời lượng, các suất chiếu
- Đăng ký và đăng nhập

Thành viên (ngoài những việc của khách):
- Chọn suất chiếu, chọn ghế trên sơ đồ phòng (ghế thường, ghế VIP, ghế đã bán có màu khác nhau, tối đa 8 ghế một lần)
- Có đồng hồ đếm ngược 5 phút ở trang chọn ghế, hết giờ thì ghế đang chọn bị bỏ và quay về trang phim
- Xem tổng tiền, xác nhận đặt vé
- Xem lịch sử vé, hủy vé trước giờ chiếu ít nhất 2 tiếng
- Xem và sửa thông tin tài khoản

Admin:
- Quản lý phim
- Quản lý phòng chiếu: số hàng, số ghế mỗi hàng, hàng VIP, có sơ đồ ghế xem trước
- Quản lý suất chiếu: không cho tạo hai suất chồng giờ trong cùng một phòng, giờ kết thúc tự tính theo thời lượng phim
- Thống kê doanh thu theo phim và theo ngày, có lọc theo khoảng ngày

## Các bài thử
- Đặt trùng ghế: mở thêm một cửa sổ ẩn danh, đăng nhập tài khoản thứ hai, cùng chọn một ghế rồi đặt lần lượt. Người đặt sau nhận lỗi 409 và thông báo nói rõ ghế nào đã có người đặt.
- Hủy vé trong 2 tiếng: đăng nhập admin, tạo một suất chiếu bắt đầu sau khoảng 1 tiếng rưỡi, dùng tài khoản thành viên đặt vé suất đó rồi thử hủy. Hệ thống sẽ từ chối.
- Chồng giờ suất chiếu: admin tạo suất mới trùng giờ với một suất có sẵn trong cùng phòng, hệ thống báo 409 kèm tên suất đang chiếm phòng.
- Sửa hoặc xóa suất chiếu, đổi sơ đồ phòng khi đã có vé: bị từ chối.

## Lỗi hay gặp
- Server báo không kết nối được MongoDB: kiểm tra lại `MONGO_URI` (mật khẩu, tên database) và Network Access trên Atlas.
- Đăng nhập báo lỗi 500: thường do thiếu `JWT_SECRET` trong `server/.env`.
- Client mở được nhưng không có dữ liệu, console báo CORS: `CLIENT_URL` chưa khớp với cổng client đang chạy.
- Chạy `npm run build` hoặc `npm install` trong PowerShell báo bị chặn script: dùng Command Prompt, hoặc chạy `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` một lần.
- Trang chọn ghế không có suất chiếu nào: suất của seed đã qua ngày, chạy lại seed hoặc tạo suất mới bằng tài khoản admin.

## API
Địa chỉ gốc là `/api`. Lỗi luôn trả về dạng `{ message, errors? }`.

| Nhóm | Đường dẫn | Ai gọi được |
|---|---|---|
| Tài khoản | /api/auth | Khách (đăng ký, đăng nhập), thành viên (thông tin cá nhân) |
| Phim | /api/movies | Xem: mọi người. Thêm, sửa, xóa: admin |
| Phòng chiếu | /api/rooms | Admin (xem một phòng: thành viên và admin) |
| Suất chiếu | /api/showtimes | Xem: mọi người. Thêm, sửa, xóa: admin |
| Vé | /api/bookings | Xem sơ đồ ghế: mọi người. Đặt, xem, hủy vé: thành viên |
| Thống kê | /api/stats | Admin |
*Chi tiết từng API, mã trạng thái và ma trận phân quyền nằm trong báo cáo.

## Triển khai và video

- Link triển khai: Chưa triển khai (chạy trên localhost, sử dụng cơ sở dữ liệu MongoDB Atlas)
- Video demo: https://drive.google.com/drive/folders/168Fkt6L3AjtD7YhTVVlEavKJ_2rdUsfK?usp=sharing

## Ghi chú

Phần chưa làm: mã QR cho vé, mã giảm giá, cập nhật ghế theo thời gian thực. Ghế đang chọn chỉ được giữ ở phía trình duyệt trong 5 phút, việc chống đặt trùng do server xử lý khi bấm xác nhận.