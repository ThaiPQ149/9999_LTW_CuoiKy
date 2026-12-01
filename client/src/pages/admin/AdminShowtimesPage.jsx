import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import useFetch from "../../hooks/useFetch";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/common/ErrorMessage";
import EmptyState from "../../components/common/EmptyState";
import Pagination from "../../components/common/Pagination";
import ShowtimeTable from "../../components/admin/ShowtimeTable";
import ConfirmModal from "../../components/admin/ConfirmModal";

const PAGE_SIZE = 10;
const emptyFilters = { movieId: "", roomId: "", date: "" };

const AdminShowtimesPage = () => {
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);

    const moviesRequest = useFetch("/movies", { limit: 100 });
    const roomsRequest = useFetch("/rooms");
    const { data, loading, error, refetch } = useFetch("/showtimes", {
        ...filters,
        page,
        limit: PAGE_SIZE
    });

    const [showtimeToDelete, setShowtimeToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const movies = moviesRequest.data?.movies ?? [];
    const rooms = roomsRequest.data?.rooms ?? [];
    const showtimes = data?.showtimes ?? [];

    const handleFilterChange = ({ target: { name, value } }) => {
        setFilters((prev) => ({ ...prev, [name]: value }));
        setPage(1);
    };

    const handleResetFilters = () => {
        setFilters(emptyFilters);
        setPage(1);
    };

    const closeDeleteModal = () => {
        setShowtimeToDelete(null);
        setDeleteError("");
    };

    const handleDelete = async () => {
        setDeleting(true);
        setDeleteError("");
        try {
            await api.delete(`/showtimes/${showtimeToDelete.id}`);
            closeDeleteModal();
            refetch();
        } catch (err) {
            setDeleteError(err.response?.data?.message || "Không thể xóa suất chiếu");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <section>
            <div className="page-head">
                <h1 className="page-title">Quản lý suất chiếu</h1>
                <Link to="/admin/showtimes/new" className="btn btn-primary">
                    Thêm suất chiếu
                </Link>
            </div>

            <div className="toolbar">
                <Select label="Phim" name="movieId" value={filters.movieId} onChange={handleFilterChange}>
                    <option value="">Tất cả phim</option>
                    {movies.map(({ _id, title }) => (
                        <option key={_id} value={_id}>
                            {title}
                        </option>
                    ))}
                </Select>
                <Select label="Phòng" name="roomId" value={filters.roomId} onChange={handleFilterChange}>
                    <option value="">Tất cả phòng</option>
                    {rooms.map(({ _id, name }) => (
                        <option key={_id} value={_id}>
                            {name}
                        </option>
                    ))}
                </Select>
                <Input label="Ngày chiếu" name="date" type="date" value={filters.date} onChange={handleFilterChange} />
                <div className="toolbar-action">
                    <Button variant="ghost" onClick={handleResetFilters}>
                        Xóa bộ lọc
                    </Button>
                </div>
            </div>

            {loading && <Loading />}
            {error && <ErrorMessage message={error} onRetry={refetch} />}
            {!loading && !error && showtimes.length === 0 && (
                <EmptyState title="Không có suất chiếu" description="Thử đổi bộ lọc hoặc thêm suất chiếu mới." />
            )}
            {!loading && !error && showtimes.length > 0 && (
                <>
                    <ShowtimeTable showtimes={showtimes} onDelete={setShowtimeToDelete} />
                    <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
                </>
            )}

            <ConfirmModal
                open={Boolean(showtimeToDelete)}
                title="Xóa suất chiếu"
                message="Bạn có chắc muốn xóa suất chiếu này không?"
                confirmText="Xóa suất chiếu"
                loading={deleting}
                error={deleteError}
                onConfirm={handleDelete}
                onCancel={closeDeleteModal}
            />
        </section>
    );
};

export default AdminShowtimesPage;
