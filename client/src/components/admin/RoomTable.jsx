import { Link } from "react-router-dom";
import Button from "../common/Button";

const RoomTable = ({ rooms, onDelete }) => (
    <div className="table-wrap">
        <table className="data-table">
            <thead>
                <tr>
                    <th>Tên phòng</th>
                    <th>Số hàng</th>
                    <th>Ghế mỗi hàng</th>
                    <th>Tổng ghế</th>
                    <th>Hàng VIP</th>
                    <th>Thao tác</th>
                </tr>
            </thead>
            <tbody>
                {rooms.map((room) => (
                    <tr key={room._id}>
                        <td>{room.name}</td>
                        <td>{room.totalRows}</td>
                        <td>{room.seatsPerRow}</td>
                        <td>{room.totalSeats}</td>
                        <td>
                            {room.vipRows.length > 0
                                ? room.vipRows.map((row) => (
                                      <span key={row} className="badge">
                                          {row}
                                      </span>
                                  ))
                                : "Không có"}
                        </td>
                        <td>
                            <div className="row-actions">
                                <Link to={`/admin/rooms/${room._id}/edit`} className="btn btn-ghost">
                                    Sửa
                                </Link>
                                <Button variant="ghost" onClick={() => onDelete(room)}>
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

export default RoomTable;
