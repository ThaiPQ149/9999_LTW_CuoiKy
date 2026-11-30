import { useState } from "react";
import useFetch from "../../hooks/useFetch";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/common/ErrorMessage";
import StatCard from "../../components/admin/StatCard";
import RevenueTable from "../../components/admin/RevenueTable";
import { formatCurrency, formatDay } from "../../utils/format";

const AdminRevenuePage = () => {
    const [range, setRange] = useState({ from: "", to: "" });
    const invalidRange = Boolean(range.from && range.to && range.from > range.to);

    const { data, loading, error, refetch } = useFetch(invalidRange ? null : "/stats/revenue", range);

    const handleChange = ({ target: { name, value } }) => {
        setRange((prev) => ({ ...prev, [name]: value }));
    };

    const movieRows = (data?.byMovie ?? []).map(({ movieId, title, revenue, tickets, bookings }) => ({
        key: movieId,
        label: title,
        revenue,
        tickets,
        bookings
    }));

    const dateRows = (data?.byDate ?? []).map(({ date, revenue, tickets, bookings }) => ({
        key: date,
        label: formatDay(date),
        revenue,
        tickets,
        bookings
    }));

    return (
        <section>
            <div className="page-head">
                <h1 className="page-title">Thống kê doanh thu</h1>
            </div>

            <div className="toolbar">
                <Input label="Từ ngày" name="from" type="date" value={range.from} onChange={handleChange} />
                <Input label="Đến ngày" name="to" type="date" value={range.to} onChange={handleChange} />
                <div className="toolbar-action">
                    <Button variant="ghost" onClick={() => setRange({ from: "", to: "" })}>
                        Xóa bộ lọc
                    </Button>
                </div>
            </div>

            {invalidRange && <ErrorMessage message="Ngày bắt đầu phải trước hoặc bằng ngày kết thúc" />}
            {!invalidRange && loading && <Loading />}
            {!invalidRange && error && <ErrorMessage message={error} onRetry={refetch} />}
            {!invalidRange && !loading && !error && data && (
                <>
                    <div className="stat-grid">
                        <StatCard label="Tổng doanh thu" value={formatCurrency(data.totals.revenue)} />
                        <StatCard label="Số vé đã bán" value={data.totals.tickets} />
                        <StatCard label="Số đơn đặt" value={data.totals.bookings} />
                    </div>
                    <RevenueTable title="Doanh thu theo phim" labelHeader="Phim" rows={movieRows} />
                    <RevenueTable title="Doanh thu theo ngày đặt vé" labelHeader="Ngày" rows={dateRows} />
                </>
            )}
        </section>
    );
};

export default AdminRevenuePage;
