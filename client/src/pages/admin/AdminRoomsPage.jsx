import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import useFetch from "../../hooks/useFetch";
import useDebounce from "../../hooks/useDebounce";
import Input from "../../components/common/Input";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/common/ErrorMessage";
import EmptyState from "../../components/common/EmptyState";
import RoomTable from "../../components/admin/RoomTable";
import ConfirmModal from "../../components/admin/ConfirmModal";

const AdminRoomsPage = () => {
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 400);
    const { data, loading, error, refetch } = useFetch("/rooms", { q: debouncedSearch });

    const [roomToDelete, setRoomToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const closeDeleteModal = () => {
        setRoomToDelete(null);
        setDeleteError("");
    };

    const handleDelete = async () => {
        setDeleting(true);
        setDeleteError("");
        try {
            await api.delete(`/rooms/${roomToDelete._id}`);
            closeDeleteModal();
            refetch();
        } catch (err) {
            setDeleteError(err.response?.data?.message || "Không thể xóa phòng chiếu");
        } finally {
            setDeleting(false);
        }
    };

    const rooms = data?.rooms ?? [];

    return (
        <section>
            <div className="page-head">
                <h1 className="page-title">Quản lý phòng chiếu</h1>
                <Link to="/admin/rooms/new" className="btn btn-primary">
                    Thêm phòng
                </Link>
            </div>

            <div className="toolbar">
                <Input
                    label="Tìm theo tên phòng"
                    value={search}
                    onChange={({ target }) => setSearch(target.value)}
                    placeholder="Ví dụ: Phòng 1"
                />
            </div>

            {loading && <Loading />}
            {error && <ErrorMessage message={error} onRetry={refetch} />}
            {!loading && !error && rooms.length === 0 && (
                <EmptyState
                    title="Chưa có phòng chiếu"
                    description={
                        debouncedSearch
                            ? "Không có phòng nào khớp với từ khóa tìm kiếm."
                            : "Hãy thêm phòng chiếu đầu tiên."
                    }
                />
            )}
            {!loading && !error && rooms.length > 0 && (
                <RoomTable rooms={rooms} onDelete={setRoomToDelete} />
            )}

            <ConfirmModal
                open={Boolean(roomToDelete)}
                title="Xóa phòng chiếu"
                message={`Bạn có chắc muốn xóa "${roomToDelete?.name ?? ""}" không?`}
                confirmText="Xóa phòng"
                loading={deleting}
                error={deleteError}
                onConfirm={handleDelete}
                onCancel={closeDeleteModal}
            />
        </section>
    );
};

export default AdminRoomsPage;
