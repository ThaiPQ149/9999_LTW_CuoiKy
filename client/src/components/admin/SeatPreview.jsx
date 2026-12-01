import { useMemo } from "react";
import { buildSeatLayout, getRowLabels } from "../../utils/seatLayout";

const SeatPreview = ({ totalRows, seatsPerRow, vipRows }) => {
    const rows = useMemo(() => {
        const layout = buildSeatLayout({ totalRows, seatsPerRow, vipRows });
        return getRowLabels(totalRows).map((row) => ({
            row,
            seats: layout.filter((seat) => seat.row === row)
        }));
    }, [totalRows, seatsPerRow, vipRows]);

    const totalSeats = totalRows * seatsPerRow;
    const vipSeats = vipRows.length * seatsPerRow;

    return (
        <div className="seat-preview">
            <div className="seat-scroll">
                <div className="seat-grid">
                    <div className="screen">MÀN HÌNH</div>
                    {rows.map(({ row, seats }) => (
                        <div key={row} className="seat-row">
                            <span className="seat-label">{row}</span>
                            {seats.map(({ number, type }) => (
                                <span
                                    key={number}
                                    className={type === "vip" ? "seat seat-vip" : "seat"}
                                    title={`${row}${number}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>
            <ul className="seat-legend">
                <li>
                    <span className="seat" /> Ghế thường
                </li>
                <li>
                    <span className="seat seat-vip" /> Ghế VIP
                </li>
            </ul>
            <p className="muted">
                Tổng {totalSeats} ghế, trong đó {vipSeats} ghế VIP.
            </p>
        </div>
    );
};

export default SeatPreview;
