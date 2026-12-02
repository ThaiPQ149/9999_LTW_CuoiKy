import api from "./axios";

const bookingApi = {
    getSeatsByShowtime: (showtimeId) => api.get(`/bookings/seats/${showtimeId}`),
    createBooking: (data) => api.post("/bookings", data),
    getMyBookings: (params) => api.get("/bookings/my", { params }),
    cancelBooking: (bookingId) => api.patch(`/bookings/${bookingId}/cancel`)
};

export default bookingApi;