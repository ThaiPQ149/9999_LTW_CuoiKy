import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";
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
    const { showtimeId: paramShowtimeId } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // 1. Lấy danh sách ghế đang chọn từ Redux Toolkit
    const selectedSeats = useSelector((state) => state.seats.selectedSeats);

    const [resolvedShowtimeId, setResolvedShowtimeId] = useState("");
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
            setLoading(true);
            setError("");
            setSecondsLeft(HOLD_SECONDS);

            try {
                let targetId = paramShowtimeId;

                // Tự thích ứng nếu trang trước điều hướng sang /booking/undefined
                if (!targetId || targetId === "undefined") {
                    const stRes = await api.get("/showtimes", {
                        params: { upcoming: true, limit: 1 }
                    });
                    const firstShowtime = stRes.data?.showtimes?.[0];
                    targetId = firstShowtime?._id || firstShowtime?.id || "";

                    if (targetId && isMounted) {
                        navigate(`/booking/${targetId}`, { replace: true });
                    }
                }

                if (!OBJECT_ID_REGEX.test(targetId)) {
                    if (isMounted) {
                        setError("Không tìm thấy suất chiếu hợp lệ để chọn ghế.");
                        setLoading(false);
                    }
                    return;
                }

                if (isMounted) {
                    setResolvedShowtimeId(targetId);
                    // 2. Đồng bộ showtimeId thật vào Redux store
                    dispatch(setShowtime(targetId));
                }

                const res = await bookingApi.getSeatsByShowtime(targetId);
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
    }, [paramShowtimeId, dispatch, navigate]);

    // Bộ đếm ngược 5 phút giữ ghế -> hết giờ dispatch clearSeats()
    useEffect(() => {
        if (loading || error) return;

        const timer = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev === 1) {
                    clearInterval(timer);
                    dispatch(clearSeats());
                    alert("Đã hết 5 phút giữ ghế! Vui lòng chọn lại suất chiếu.");
                    navigate(-1);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [loading, error, navigate, dispatch]);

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
        if (selectedSeats.length === 0 || submitting || secondsLeft === 0 || !resolvedShowtimeId) return;

        try {
            setSubmitting(true);
            setNotice("");
            const payload = {
                showtimeId: resolvedShowtimeId,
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
                const res = await bookingApi.getSeatsByShowtime(resolvedShowtimeId);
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
                <p style={{ color: "#dc2626", marginBottom: 12 }}>{error}</p>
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
                        <p style={styles.subTitle}>
                            Phòng: <strong>{showtime?.room?.name}</strong> • Suất chiếu:{" "}
                            <strong>{formatDateTime(showtime?.startTime)}</strong>
                        </p>
                    </div>
                </div>

                {/* Đồng hồ đếm ngược 5 phút */}
                <div
                    style={{
                        ...styles.timerBox,
                        backgroundColor: isUrgent ? "#fef2f2" : "#f8fafc",
                        borderColor: isUrgent ? "#ef4444" : "#cbd5e1",
                        color: isUrgent ? "#dc2626" : "#0f172a"
                    }}
                >
                    <span style={styles.timerLabel}>Thời gian giữ ghế</span>
                    <span style={styles.timerValue}>{formatCountdown(secondsLeft)}</span>
                </div>
            </div>

            {notice && <div style={styles.alertBox}>{notice}</div>}

            <div style={styles.mainGrid}>
                <div style={styles.seatArea}>
                    <div style={styles.screenWrapper}>
                        <div style={styles.screenBar}>MÀN HÌNH CHIẾU</div>
                    </div>

                    <div style={styles.rowsWrapper}>
                        {rows.map(({ row, items }) => (
                            <div key={row} style={styles.seatRow}>
                                <span style={styles.rowLabel}>{row}</span>
                                <div style={styles.rowSeats}>
                                    {items.map((seat) => {
                                        const isSelected = selectedSeats.some(
                                            (s) => s.row === seat.row && s.number === seat.number
                                        );
                                        let bg = "#e2e8f0";
                                        let color = "#1e293b";
                                        let border = "1px solid #cbd5e1";

                                        if (seat.isBooked) {
                                            bg = "#94a3b8";
                                            color = "#f8fafc";
                                            border = "1px solid #64748b";
                                        } else if (isSelected) {
                                            bg = "#16a34a";
                                            color = "#ffffff";
                                            border = "1px solid #15803d";
                                        } else if (seat.type === "vip") {
                                            bg = "#fef3c7";
                                            color = "#92400e";
                                            border = "1px solid #f59e0b";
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
                                                    opacity: seat.isBooked ? 0.65 : 1
                                                }}
                                            >
                                                {seat.seatKey}
                                            </button>
                                        );
                                    })}
                                </div>
                                <span style={styles.rowLabel}>{row}</span>
                            </div>
                        ))}
                    </div>

                    <div style={styles.legend}>
                        <div style={styles.legendItem}>
                            <span
                                style={{
                                    ...styles.legendBox,
                                    backgroundColor: "#e2e8f0",
                                    border: "1px solid #cbd5e1"
                                }}
                            />
                            <span>Ghế thường ({formatCurrency(showtime?.normalPrice)})</span>
                        </div>
                        <div style={styles.legendItem}>
                            <span
                                style={{
                                    ...styles.legendBox,
                                    backgroundColor: "#fef3c7",
                                    border: "1px solid #f59e0b"
                                }}
                            />
                            <span>Ghế VIP ({formatCurrency(showtime?.vipPrice)})</span>
                        </div>
                        <div style={styles.legendItem}>
                            <span style={{ ...styles.legendBox, backgroundColor: "#16a34a" }} />
                            <span>Đang chọn</span>
                        </div>
                        <div style={styles.legendItem}>
                            <span style={{ ...styles.legendBox, backgroundColor: "#94a3b8" }} />
                            <span>Đã đặt</span>
                        </div>
                    </div>
                </div>

                <div style={styles.summaryCard}>
                    <h3 style={styles.summaryTitle}>Thông tin đặt vé</h3>
                    <div style={styles.summaryRow}>
                        <span>Phim:</span>
                        <strong>{showtime?.movie?.title}</strong>
                    </div>
                    <div style={styles.summaryRow}>
                        <span>Phòng chiếu:</span>
                        <strong>{showtime?.room?.name}</strong>
                    </div>
                    <div style={styles.summaryRow}>
                        <span>Suất chiếu:</span>
                        <strong>{formatDateTime(showtime?.startTime)}</strong>
                    </div>
                    <div style={styles.summaryRow}>
                        <span>
                            Ghế đã chọn ({selectedSeats.length}/{MAX_SEATS}):
                        </span>
                        <strong>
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
    container: { maxWidth: 1100, margin: "24px auto", padding: "0 16px" },
    centerBox: { textAlign: "center", padding: "60px 16px", fontSize: 16 },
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
        borderRadius: 6,
        border: "1px solid #cbd5e1",
        background: "#fff",
        cursor: "pointer"
    },
    title: { margin: 0, fontSize: 22 },
    subTitle: { margin: "4px 0 0", color: "#475569", fontSize: 14 },
    timerBox: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "8px 16px",
        borderRadius: 10,
        border: "1px solid #cbd5e1",
        minWidth: 135
    },
    timerLabel: { fontSize: 12, opacity: 0.8 },
    timerValue: { fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" },
    alertBox: {
        backgroundColor: "#fef2f2",
        color: "#b91c1c",
        border: "1px solid #fecaca",
        padding: "12px 16px",
        borderRadius: 8,
        marginBottom: 16,
        fontWeight: 500
    },
    mainGrid: {
        display: "grid",
        gridTemplateColumns: "1fr 320px",
        gap: 24,
        alignItems: "start"
    },
    seatArea: {
        backgroundColor: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: 24,
        overflowX: "auto"
    },
    screenWrapper: { textAlign: "center", marginBottom: 28 },
    screenBar: {
        width: "75%",
        margin: "0 auto",
        padding: "8px 0",
        backgroundColor: "#334155",
        color: "#f8fafc",
        borderRadius: "4px 4px 20px 20px",
        fontSize: 13,
        letterSpacing: 3,
        fontWeight: 600
    },
    rowsWrapper: { display: "flex", flexDirection: "column", gap: 10, alignItems: "center" },
    seatRow: { display: "flex", alignItems: "center", gap: 12 },
    rowLabel: { width: 20, textAlign: "center", fontWeight: 700, color: "#64748b" },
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
        borderTop: "1px solid #e2e8f0",
        fontSize: 13
    },
    legendItem: { display: "flex", alignItems: "center", gap: 8 },
    legendBox: { width: 18, height: 18, borderRadius: 4, display: "inline-block" },
    summaryCard: {
        backgroundColor: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: 20
    },
    summaryTitle: { margin: "0 0 16px", fontSize: 18 },
    summaryRow: {
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 12,
        fontSize: 14,
        color: "#334155"
    },
    divider: { border: "none", borderTop: "1px solid #e2e8f0", margin: "16px 0" },
    totalRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20
    },
    totalPrice: { fontSize: 20, fontWeight: 700, color: "#dc2626" },
    confirmBtn: {
        width: "100%",
        padding: "12px 16px",
        backgroundColor: "#dc2626",
        color: "#fff",
        border: "none",
        borderRadius: 8,
        fontSize: 15,
        fontWeight: 600
    },
    secondaryBtn: {
        padding: "8px 16px",
        borderRadius: 6,
        border: "1px solid #cbd5e1",
        background: "#fff",
        cursor: "pointer"
    }
};

export default SeatSelectionPage;