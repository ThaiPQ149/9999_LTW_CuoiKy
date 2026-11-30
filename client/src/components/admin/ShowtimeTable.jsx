import { Link } from "react-router-dom";
import Button from "../common/Button";
import { formatCurrency, formatDateTime } from "../../utils/format";

const ShowtimeTable = ({ showtimes, onDelete }) => (
    <div className="table-wrap">
        <table className="data-table">
            <thead>
                <tr>
                    <th>Phim</th>
                    <th>Phòng</th>
                    <th>Bắt đầu</th>
                    <th>Kết thúc</th>
                    <th>Giá thường</th>
                    <th>Giá VIP</th>
                    <th>Thao tác</th>
                </tr>
            </thead>
            <tbody>
                {showtimes.map((showtime) => (
                    <tr key={showtime.id}>
                        <td>{showtime.movie?.title ?? "Phim đã xóa"}</td>
                        <td>{showtime.room?.name ?? "Phòng đã xóa"}</td>
                        <td>{formatDateTime(showtime.startTime)}</td>
                        <td>{formatDateTime(showtime.endTime)}</td>
                        <td>{formatCurrency(showtime.normalPrice)}</td>
                        <td>{formatCurrency(showtime.vipPrice)}</td>
                        <td>
                            <div className="row-actions">
                                <Link to={`/admin/showtimes/${showtime.id}/edit`} className="btn btn-ghost">
                                    Sửa
                                </Link>
                                <Button variant="ghost" onClick={() => onDelete(showtime)}>
                                    Xóa
                                </Button>
                            </div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

export default ShowtimeTable;
