import { formatCurrency } from "../../utils/format";

const RevenueTable = ({ title, labelHeader, rows }) => {
    const maxRevenue = Math.max(...rows.map(({ revenue }) => revenue), 1);

    return (
        <section className="section-block">
            <h2>{title}</h2>
            {rows.length === 0 ? (
                <p className="muted">Chưa có dữ liệu trong khoảng thời gian này.</p>
            ) : (
                <div className="table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>{labelHeader}</th>
                                <th>Doanh thu</th>
                                <th>Số vé</th>
                                <th>Số đơn</th>
                                <th>Tỷ trọng</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(({ key, label, revenue, tickets, bookings }) => (
                                <tr key={key}>
                                    <td>{label}</td>
                                    <td>{formatCurrency(revenue)}</td>
                                    <td>{tickets}</td>
                                    <td>{bookings}</td>
                                    <td className="bar-cell">
                                        <div className="bar">
                                            <div
                                                className="bar-fill"
                                                style={{ width: `${(revenue / maxRevenue) * 100}%` }}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
};

export default RevenueTable;
