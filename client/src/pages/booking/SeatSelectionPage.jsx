import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import bookingApi from "../../api/bookingApi";
import { MAX_SEATS, clearSeats, setShowtime, toggleSeat } from "../../features/seats/seatSlice";

const HOLD_SECONDS = 5 * 60; // 5 phút = 300 giây
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const formatCurrency = (amount) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

const formatDateTime = (isoString) => {
    if (!isoString) return "";
    return new Date(isoString).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
};

const formatCountdown = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const SeatSelectionPage = () => {
    const { showtimeId } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // 1. Lấy danh sách ghế đang chọn từ Redux Toolkit
    const selectedSeats = useSelector((state) => state.seats.selectedSeats);

    const [showtime, setShowtimeData] = useState(null);
    const [seats, setSeats] = useState([]);
    const [secondsLeft, setSecondsLeft] = useState(HOLD_SECONDS);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadSeats = async () => {
            if (!showtimeId || !OBJECT_ID_REGEX.test(showtimeId)) {
                if (isMounted) {
                    setError("Mã suất chiếu không hợp lệ. Vui lòng chọn lại suất chiếu từ trang phim.");
                    setLoading(false);
                }
                return;
            }

            setLoading(true);
            setError("");
            setNotice("");
            setSecondsLeft(HOLD_SECONDS);

            // 2. Đồng bộ showtimeId vào Redux store khi vào trang
            dispatch(setShowtime(showtimeId));

            try {
                const res = await bookingApi.getSeatsByShowtime(showtimeId);
                if (!isMounted) return;
                setShowtimeData(res.data.showtime);
                setSeats(res.data.seats || []);
            } catch (err) {
                if (!isMounted) return;
                setError(err.response?.data?.message || "Không thể tải sơ đồ ghế của suất chiếu này.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadSeats();

        return () => {
            isMounted = false;
        };
    }, [showtimeId, dispatch]);

    // Bộ đếm ngược thuần túy: chỉ giảm secondsLeft mỗi giây (không gọi side-effect bên trong updater)
    useEffect(() => {
        if (loading || error || secondsLeft <= 0) return;

        const timer = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [loading, error, secondsLeft]);

    // Xử lý khi hết giờ giữ ghế (chạy đúng 1 lần kể cả trong StrictMode)
    useEffect(() => {
        if (loading || error || secondsLeft > 0) return;

        dispatch(clearSeats());
        alert("Đã hết 5 phút giữ ghế! Vui lòng chọn lại suất chiếu.");

        const movieId =
            showtime?.movie?._id ||
            showtime?.movie?.id ||
            (typeof showtime?.movieId === "object" ? showtime.movieId?._id : showtime?.movieId);

        navigate(movieId ? `/movies/${movieId}` : "/", { replace: true });
    }, [loading, error, secondsLeft, showtime, dispatch, navigate]);

    const rows = useMemo(() => {
        const grouped = {};
        seats.forEach((seat) => {
            if (!grouped[seat.row]) grouped[seat.row] = [];
            grouped[seat.row].push(seat);
        });
        return Object.keys(grouped)
            .sort()
            .map((rowLetter) => ({
                row: rowLetter,
                items: grouped[rowLetter].sort((a, b) => a.number - b.number)
            }));
    }, [seats]);

    // 3. Kiểm tra giới hạn 8 ghế trước khi dispatch toggleSeat
    const handleToggleSeat = (seat) => {
        if (seat.isBooked || submitting || secondsLeft === 0) return;
        setNotice("");

        const isAlreadySelected = selectedSeats.some(
            (s) => s.row === seat.row && s.number === seat.number
        );

        if (!isAlreadySelected && selectedSeats.length === MAX_SEATS) {
            setNotice(`Bạn chỉ được chọn tối đa ${MAX_SEATS} ghế cho mỗi lần đặt.`);
            return;
        }

        dispatch(
            toggleSeat({
                row: seat.row,
                number: seat.number,
                type: seat.type,
                price: seat.price
            })
        );
    };

    const totalPrice = useMemo(
        () => selectedSeats.reduce((sum, seat) => sum + (seat.price || 0), 0),
        [selectedSeats]
    );

    const handleConfirmBooking = async () => {
        if (selectedSeats.length === 0 || submitting || secondsLeft === 0) return;

        try {
            setSubmitting(true);
            setNotice("");
            const payload = {
                showtimeId,
                seats: selectedSeats.map(({ row, number }) => ({ row, number }))
            };
            await bookingApi.createBooking(payload);

            // Đặt xong -> xóa danh sách ghế trong Redux store
            dispatch(clearSeats());
            alert("Đặt vé thành công! Đang chuyển tới trang Vé của tôi.");
            navigate("/my-tickets");
        } catch (err) {
            const status = err.response?.status;
            const msg = err.response?.data?.message || "Đặt vé thất bại, vui lòng thử lại.";
            setNotice(msg);

            if (status === 409) {
                const res = await bookingApi.getSeatsByShowtime(showtimeId);
                const latestSeats = res.data.seats || [];
                setSeats(latestSeats);

                const bookedSet = new Set(
                    latestSeats.filter((s) => s.isBooked).map((s) => s.seatKey)
                );
                selectedSeats.forEach((s) => {
                    const key = `${s.row}${s.number}`;
                    if (bookedSet.has(key)) {
                        dispatch(
                            toggleSeat({
                                row: s.row,
                                number: s.number,
                                type: s.type,
                                price: s.price
                            })
                        );
                    }
                });
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div style={styles.centerBox}>Đang tải sơ đồ phòng chiếu...</div>;
    }

    if (error) {
        return (
            <div style={styles.centerBox}>
                <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>
                <button type="button" style={styles.secondaryBtn} onClick={() => navigate(-1)}>
                    Quay lại
                </button>
            </div>
        );
    }

    const isSubmitDisabled = selectedSeats.length === 0 || submitting || secondsLeft === 0;
    const isUrgent = Math.floor(secondsLeft / 60) === 0;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={styles.headerLeft}>
                    <button type="button" style={styles.backBtn} onClick={() => navigate(-1)}>
                        ← Quay lại
                    </button>
                    <div>
                        <h2 style={styles.title}>{showtime?.movie?.title || "Chọn ghế xem phim"}</h2>
                        <p className="muted" style={styles.subTitle}>
                            Phòng: <strong style={styles.strongText}>{showtime?.room?.name}</strong> • Suất chiếu:{" "}
                            <strong style={styles.strongText}>{formatDateTime(showtime?.startTime)}</strong>
                        </p>
                    </div>
                </div>

                {/* Đồng hồ đếm ngược 5 phút */}
                <div
                    style={{
                        ...styles.timerBox,
                        backgroundColor: isUrgent ? "rgba(239, 68, 68, 0.14)" : "var(--surface)",
                        borderColor: isUrgent ? "#ef4444" : "var(--border)",
                        color: isUrgent ? "#ef4444" : "var(--text)"
                    }}
                >
                    <span style={styles.timerLabel}>Thời gian giữ ghế</span>
                    <span style={styles.timerValue}>{formatCountdown(secondsLeft)}</span>
                </div>
            </div>

            {notice && <div style={styles.alertBox}>{notice}</div>}

            <div className="seat-layout">
                <div style={styles.seatArea}>
                    <div style={styles.screenWrapper}>
                        <div style={styles.screenBar}>MÀN HÌNH CHIẾU</div>
                    </div>

                    <div style={styles.rowsWrapper}>
                        {rows.map(({ row, items }) => (
                            <div key={row} style={styles.seatRow}>
                                <span className="muted" style={styles.rowLabel}>{row}</span>
                                <div style={styles.rowSeats}>
                                    {items.map((seat) => {
                                        const isSelected = selectedSeats.some(
                                            (s) => s.row === seat.row && s.number === seat.number
                                        );
                                        let bg = "rgba(148, 163, 184, 0.18)";
                                        let color = "var(--text)";
                                        let border = "1px solid var(--border)";

                                        if (seat.isBooked) {
                                            bg = "rgba(100, 116, 139, 0.35)";
                                            color = "var(--muted)";
                                            border = "1px solid rgba(100, 116, 139, 0.45)";
                                        } else if (isSelected) {
                                            bg = "#16a34a";
                                            color = "#ffffff";
                                            border = "1px solid #15803d";
                                        } else if (seat.type === "vip") {
                                            bg = "rgba(245, 158, 11, 0.22)";
                                            color = "#f59e0b";
                                            border = "1px solid rgba(245, 158, 11, 0.65)";
                                        }

                                        return (
                                            <button
                                                key={seat.seatKey}
                                                type="button"
                                                disabled={seat.isBooked}
                                                onClick={() => handleToggleSeat(seat)}
                                                title={`${seat.seatKey} (${
                                                    seat.type === "vip" ? "VIP" : "Thường"
                                                }) - ${formatCurrency(seat.price)}`}
                                                style={{
                                                    ...styles.seatBtn,
                                                    backgroundColor: bg,
                                                    color,
                                                    border,
                                                    cursor: seat.isBooked ? "not-allowed" : "pointer",
                                                    opacity: seat.isBooked ? 0.55 : 1
                                                }}
                                            >
                                                {seat.seatKey}
                                            </button>
                                        );
                                    })}
                                </div>
                                <span className="muted" style={styles.rowLabel}>{row}</span>
                            </div>
                        ))}
                    </div>

                    <div style={styles.legend}>
                        <div style={styles.legendItem}>
                            <span
                                style={{
                                    ...styles.legendBox,
                                    backgroundColor: "rgba(148, 163, 184, 0.18)",
                                    border: "1px solid var(--border)"
                                }}
                            />
                            <span>Ghế thường ({formatCurrency(showtime?.normalPrice)})</span>
                        </div>
                        <div style={styles.legendItem}>
                            <span
                                style={{
                                    ...styles.legendBox,
                                    backgroundColor: "rgba(245, 158, 11, 0.22)",
                                    border: "1px solid rgba(245, 158, 11, 0.65)"
                                }}
                            />
                            <span>Ghế VIP ({formatCurrency(showtime?.vipPrice)})</span>
                        </div>
                        <div style={styles.legendItem}>
                            <span style={{ ...styles.legendBox, backgroundColor: "#16a34a" }} />
                            <span>Đang chọn</span>
                        </div>
                        <div style={styles.legendItem}>
                            <span
                                style={{
                                    ...styles.legendBox,
                                    backgroundColor: "rgba(100, 116, 139, 0.35)",
                                    border: "1px solid rgba(100, 116, 139, 0.45)"
                                }}
                            />
                            <span>Đã đặt</span>
                        </div>
                    </div>
                </div>

                <div style={styles.summaryCard}>
                    <h3 style={styles.summaryTitle}>Thông tin đặt vé</h3>
                    <div style={styles.summaryRow}>
                        <span className="muted">Phim:</span>
                        <strong style={styles.strongText}>{showtime?.movie?.title}</strong>
                    </div>
                    <div style={styles.summaryRow}>
                        <span className="muted">Phòng chiếu:</span>
                        <strong style={styles.strongText}>{showtime?.room?.name}</strong>
                    </div>
                    <div style={styles.summaryRow}>
                        <span className="muted">Suất chiếu:</span>
                        <strong style={styles.strongText}>{formatDateTime(showtime?.startTime)}</strong>
                    </div>
                    <div style={styles.summaryRow}>
                        <span className="muted">
                            Ghế đã chọn ({selectedSeats.length}/{MAX_SEATS}):
                        </span>
                        <strong style={styles.strongText}>
                            {selectedSeats.length === 0
                                ? "Chưa chọn ghế"
                                : selectedSeats
                                      .map((s) => `${s.row}${s.number}`)
                                      .sort()
                                      .join(", ")}
                        </strong>
                    </div>

                    <hr style={styles.divider} />

                    <div style={styles.totalRow}>
                        <span>Tổng thanh toán:</span>
                        <span style={styles.totalPrice}>{formatCurrency(totalPrice)}</span>
                    </div>

                    <button
                        type="button"
                        disabled={isSubmitDisabled}
                        onClick={handleConfirmBooking}
                        className="btn btn-primary"
                        style={{
                            ...styles.confirmBtn,
                            opacity: isSubmitDisabled ? 0.5 : 1,
                            cursor: isSubmitDisabled ? "not-allowed" : "pointer"
                        }}
                    >
                        {submitting ? "Đang xử lý đặt vé..." : "Xác nhận đặt vé"}
                    </button>
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: { maxWidth: 1100, margin: "24px auto", padding: "0 16px", color: "var(--text)" },
    centerBox: { textAlign: "center", padding: "60px 16px", fontSize: 16, color: "var(--text)" },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 16,
        marginBottom: 20
    },
    headerLeft: { display: "flex", alignItems: "center", gap: 16 },
    backBtn: {
        padding: "8px 14px",
        borderRadius: "var(--radius, 8px)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--text)",
        cursor: "pointer"
    },
    title: { margin: 0, fontSize: 22, color: "var(--text)" },
    subTitle: { margin: "4px 0 0", fontSize: 14 },
    strongText: { color: "var(--text)" },
    timerBox: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "8px 16px",
        borderRadius: "var(--radius, 10px)",
        border: "1px solid var(--border)",
        minWidth: 135
    },
    timerLabel: { fontSize: 12, opacity: 0.8 },
    timerValue: { fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" },
    alertBox: {
        backgroundColor: "rgba(239, 68, 68, 0.14)",
        color: "#ef4444",
        border: "1px solid rgba(239, 68, 68, 0.45)",
        padding: "12px 16px",
        borderRadius: "var(--radius, 8px)",
        marginBottom: 16,
        fontWeight: 500
    },
    seatArea: {
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius, 12px)",
        padding: 24,
        overflowX: "auto"
    },
    screenWrapper: { textAlign: "center", marginBottom: 28 },
    screenBar: {
        width: "75%",
        margin: "0 auto",
        padding: "8px 0",
        backgroundColor: "rgba(148, 163, 184, 0.25)",
        color: "var(--text)",
        border: "1px solid var(--border)",
        borderRadius: "4px 4px 20px 20px",
        fontSize: 13,
        letterSpacing: 3,
        fontWeight: 600
    },
    rowsWrapper: { display: "flex", flexDirection: "column", gap: 10, alignItems: "center" },
    seatRow: { display: "flex", alignItems: "center", gap: 12 },
    rowLabel: { width: 20, textAlign: "center", fontWeight: 700 },
    rowSeats: { display: "flex", gap: 8 },
    seatBtn: {
        width: 42,
        height: 36,
        borderRadius: 6,
        fontSize: 12,
        fontWeight: 600
    },
    legend: {
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: 20,
        marginTop: 28,
        paddingTop: 16,
        borderTop: "1px solid var(--border)",
        fontSize: 13,
        color: "var(--text)"
    },
    legendItem: { display: "flex", alignItems: "center", gap: 8 },
    legendBox: { width: 18, height: 18, borderRadius: 4, display: "inline-block" },
    summaryCard: {
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius, 12px)",
        padding: 20
    },
    summaryTitle: { margin: "0 0 16px", fontSize: 18, color: "var(--text)" },
    summaryRow: {
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 12,
        fontSize: 14
    },
    divider: { border: "none", borderTop: "1px solid var(--border)", margin: "16px 0" },
    totalRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20,
        color: "var(--text)"
    },
    totalPrice: { fontSize: 20, fontWeight: 700, color: "#ef4444" },
    confirmBtn: {
        width: "100%",
        padding: "12px 16px",
        backgroundColor: "#dc2626",
        color: "#fff",
        border: "none",
        borderRadius: "var(--radius, 8px)",
        fontSize: 15,
        fontWeight: 600
    },
    secondaryBtn: {
        padding: "8px 16px",
        borderRadius: "var(--radius, 6px)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--text)",
        cursor: "pointer"
    }
};

export default SeatSelectionPage;