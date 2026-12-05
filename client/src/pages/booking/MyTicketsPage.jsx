import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import bookingApi from "../../api/bookingApi";

const formatCurrency = (amount) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

const formatDateTime = (isoString) => {
    if (!isoString) return "Chưa cập nhật";
    return new Date(isoString).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
};

const MyTicketsPage = () => {
    const [bookings, setBookings] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [nowMs, setNowMs] = useState(() => Date.now());

    const limit = 5;

    useEffect(() => {
        const timer = setInterval(() => {
            setNowMs(Date.now());
        }, 60 * 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadBookings = async () => {
            setLoading(true);
            setError("");
            try {
                const params = { page, limit };
                if (statusFilter) params.status = statusFilter;

                const res = await bookingApi.getMyBookings(params);
                if (!isMounted) return;
                setBookings(res.data.bookings || []);
                setPage(res.data.page || 1);
                setTotalPages(res.data.totalPages || 1);
                setTotal(res.data.total || 0);
            } catch (err) {
                if (!isMounted) return;
                setError(err.response?.data?.message || "Không thể tải danh sách vé đã đặt.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadBookings();

        return () => {
            isMounted = false;
        };
    }, [page, statusFilter]);

    const reloadBookings = useCallback(async () => {
        try {
            setLoading(true);
            const params = { page, limit };
            if (statusFilter) params.status = statusFilter;
            const res = await bookingApi.getMyBookings(params);
            setBookings(res.data.bookings || []);
            setPage(res.data.page || 1);
            setTotalPages(res.data.totalPages || 1);
            setTotal(res.data.total || 0);
        } catch (err) {
            setError(err.response?.data?.message || "Không thể tải lại danh sách vé.");
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    const canCancelTicket = (booking) => {
        if (booking.status !== "confirmed") return false;
        const startTime = booking.showtimeId?.startTime;
        if (!startTime) return false;
        const cutoffMs = 2 * 60 * 60 * 1000;
        const diffMs = new Date(startTime).getTime() - nowMs;
        return Math.sign(diffMs - cutoffMs) === 1;
    };

    const handleCancelBooking = async (bookingId) => {
        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn hủy vé này không? Ghế đã đặt sẽ được mở lại cho người khác."
        );
        if (!confirmed) return;

        try {
            setCancellingId(bookingId);
            setMessage("");
            setError("");
            await bookingApi.cancelBooking(bookingId);
            setMessage("Hủy vé thành công!");
            await reloadBookings();
        } catch (err) {
            setError(err.response?.data?.message || "Hủy vé thất bại, vui lòng thử lại.");
        } finally {
            setCancellingId("");
        }
    };

    const handleChangeFilter = (newStatus) => {
        setStatusFilter(newStatus);
        setPage(1);
    };

    const isFirstPage = page === 1;
    const isLastPage = page === totalPages;
    const hasPagination = !loading && totalPages !== 1;

    return (
        <div style={styles.container}>
            <div style={styles.headerRow}>
                <div>
                    <h2 style={styles.title}>Vé của tôi</h2>
                    <p className="muted" style={styles.subTitle}>Tổng cộng: {total} đơn đặt vé</p>
                </div>

                <div style={styles.filterGroup}>
                    {[
                        { label: "Tất cả", value: "" },
                        { label: "Đã đặt", value: "confirmed" },
                        { label: "Đã hủy", value: "cancelled" }
                    ].map((tab) => {
                        const isActive = statusFilter === tab.value;
                        return (
                            <button
                                key={tab.value}
                                type="button"
                                onClick={() => handleChangeFilter(tab.value)}
                                style={{
                                    ...styles.filterBtn,
                                    backgroundColor: isActive ? "#dc2626" : "var(--surface)",
                                    color: isActive ? "#ffffff" : "var(--text)",
                                    borderColor: isActive ? "#dc2626" : "var(--border)"
                                }}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {message && <div style={styles.successBox}>{message}</div>}
            {error && <div style={styles.errorBox}>{error}</div>}

            {loading ? (
                <div className="muted" style={styles.centerBox}>Đang tải lịch sử đặt vé...</div>
            ) : bookings.length === 0 ? (
                <div style={styles.emptyBox}>
                    <p style={{ marginBottom: 12 }}>Bạn chưa có đơn đặt vé nào trong mục này.</p>
                    <Link to="/" style={styles.primaryLink}>
                        Xem danh sách phim đang chiếu
                    </Link>
                </div>
            ) : (
                <div style={styles.listWrapper}>
                    {bookings.map((booking) => {
                        const movie = booking.showtimeId?.movieId;
                        const room = booking.showtimeId?.roomId;
                        const isConfirmed = booking.status === "confirmed";
                        const allowCancel = canCancelTicket(booking);

                        return (
                            <div key={booking._id} style={styles.card}>
                                {movie?.poster && (
                                    <img
                                        src={movie.poster}
                                        alt={movie.title}
                                        style={styles.poster}
                                    />
                                )}

                                <div style={styles.cardBody}>
                                    <div style={styles.cardTop}>
                                        <h3 style={styles.movieTitle}>
                                            {movie?.title || "Suất chiếu phim"}
                                        </h3>
                                        <span
                                            style={{
                                                ...styles.badge,
                                                backgroundColor: isConfirmed
                                                    ? "rgba(22, 163, 74, 0.18)"
                                                    : "rgba(239, 68, 68, 0.18)",
                                                color: isConfirmed ? "#22c55e" : "#ef4444",
                                                border: isConfirmed
                                                    ? "1px solid rgba(34, 197, 94, 0.4)"
                                                    : "1px solid rgba(239, 68, 68, 0.4)"
                                            }}
                                        >
                                            {isConfirmed ? "Đã xác nhận" : "Đã hủy"}
                                        </span>
                                    </div>

                                    <p className="muted" style={styles.metaText}>
                                        Phòng chiếu: <strong style={styles.strongText}>{room?.name || "N/A"}</strong> • Suất
                                        chiếu: <strong style={styles.strongText}>{formatDateTime(booking.showtimeId?.startTime)}</strong>
                                    </p>

                                    <p className="muted" style={styles.metaText}>
                                        Ghế đã đặt:{" "}
                                        <strong style={styles.strongText}>
                                            {booking.seats
                                                ?.map(
                                                    (s) =>
                                                        `${s.row}${s.number} (${
                                                            s.type === "vip" ? "VIP" : "Thường"
                                                        })`
                                                )
                                                .join(", ")}
                                        </strong>
                                    </p>

                                    <p className="muted" style={styles.metaText}>
                                        Ngày đặt: {formatDateTime(booking.createdAt)} • Mã vé:{" "}
                                        <code style={styles.codeText}>{booking._id}</code>
                                    </p>

                                    <div style={styles.cardBottom}>
                                        <span style={styles.priceText}>
                                            Tổng tiền: {formatCurrency(booking.totalPrice)}
                                        </span>

                                        {allowCancel ? (
                                            <button
                                                type="button"
                                                disabled={cancellingId === booking._id}
                                                onClick={() => handleCancelBooking(booking._id)}
                                                style={styles.cancelBtn}
                                            >
                                                {cancellingId === booking._id
                                                    ? "Đang hủy..."
                                                    : "Hủy vé"}
                                            </button>
                                        ) : (
                                            isConfirmed && (
                                                <span className="muted" style={styles.mutedNote}>
                                                    Đã quá hạn hủy vé (trước giờ chiếu 2 tiếng)
                                                </span>
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {hasPagination && (
                <div style={styles.pagination}>
                    <button
                        type="button"
                        disabled={isFirstPage}
                        onClick={() => setPage((p) => p - 1)}
                        style={{
                            ...styles.pageBtn,
                            opacity: isFirstPage ? 0.5 : 1,
                            cursor: isFirstPage ? "not-allowed" : "pointer"
                        }}
                    >
                        ← Trang trước
                    </button>
                    <span style={styles.pageInfo}>
                        Trang <strong>{page}</strong> / {totalPages}
                    </span>
                    <button
                        type="button"
                        disabled={isLastPage}
                        onClick={() => setPage((p) => p + 1)}
                        style={{
                            ...styles.pageBtn,
                            opacity: isLastPage ? 0.5 : 1,
                            cursor: isLastPage ? "not-allowed" : "pointer"
                        }}
                    >
                        Trang sau →
                    </button>
                </div>
            )}
        </div>
    );
};

const styles = {
    container: { maxWidth: 960, margin: "24px auto", padding: "0 16px", color: "var(--text)" },
    headerRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 20
    },
    title: { margin: 0, fontSize: 24, color: "var(--text)" },
    subTitle: { margin: "4px 0 0", fontSize: 14 },
    strongText: { color: "var(--text)" },
    codeText: {
        fontSize: 12,
        padding: "2px 6px",
        borderRadius: 4,
        backgroundColor: "rgba(148, 163, 184, 0.16)",
        color: "var(--text)"
    },
    filterGroup: { display: "flex", gap: 8 },
    filterBtn: {
        padding: "8px 14px",
        borderRadius: "var(--radius, 8px)",
        border: "1px solid var(--border)",
        fontSize: 13,
        fontWeight: 600,
        cursor: "pointer"
    },
    successBox: {
        backgroundColor: "rgba(22, 163, 74, 0.16)",
        color: "#22c55e",
        border: "1px solid rgba(34, 197, 94, 0.45)",
        padding: "12px 16px",
        borderRadius: "var(--radius, 8px)",
        marginBottom: 16
    },
    errorBox: {
        backgroundColor: "rgba(239, 68, 68, 0.16)",
        color: "#ef4444",
        border: "1px solid rgba(239, 68, 68, 0.45)",
        padding: "12px 16px",
        borderRadius: "var(--radius, 8px)",
        marginBottom: 16
    },
    centerBox: { textAlign: "center", padding: "48px 16px" },
    emptyBox: {
        textAlign: "center",
        padding: "48px 16px",
        backgroundColor: "var(--surface)",
        color: "var(--text)",
        borderRadius: "var(--radius, 12px)",
        border: "1px solid var(--border)"
    },
    primaryLink: {
        display: "inline-block",
        padding: "10px 18px",
        backgroundColor: "#dc2626",
        color: "#fff",
        borderRadius: "var(--radius, 8px)",
        textDecoration: "none",
        fontWeight: 600
    },
    listWrapper: { display: "flex", flexDirection: "column", gap: 16 },
    card: {
        display: "flex",
        flexWrap: "wrap",
        gap: 16,
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius, 12px)",
        padding: 16
    },
    poster: { width: 90, height: 130, objectFit: "cover", borderRadius: 8, flexShrink: 0 },
    cardBody: { flex: 1, minWidth: 200, display: "flex", flexDirection: "column", justifyContent: "space-between" },
    cardTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
    movieTitle: { margin: 0, fontSize: 18, color: "var(--text)" },
    badge: {
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap"
    },
    metaText: { margin: "6px 0", fontSize: 14 },
    cardBottom: {
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 10,
        paddingTop: 10,
        borderTop: "1px solid var(--border)"
    },
    priceText: { fontSize: 16, fontWeight: 700, color: "#ef4444" },
    cancelBtn: {
        padding: "8px 16px",
        backgroundColor: "#ef4444",
        color: "#fff",
        border: "none",
        borderRadius: 6,
        fontSize: 13,
        fontWeight: 600,
        whiteSpace: "nowrap",
        cursor: "pointer"
    },
    mutedNote: { fontSize: 12, fontStyle: "italic" },
    pagination: {
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 16,
        marginTop: 24
    },
    pageBtn: {
        padding: "8px 14px",
        borderRadius: 6,
        border: "1px solid var(--border)",
        backgroundColor: "var(--surface)",
        color: "var(--text)",
        fontSize: 13,
        fontWeight: 600
    },
    pageInfo: { fontSize: 14, color: "var(--text)" }
};

export default MyTicketsPage;