import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";
import useFetch from "../../hooks/useFetch";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/common/ErrorMessage";
import RoomForm from "../../components/admin/RoomForm";

const AdminRoomFormPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const { data, loading, error } = useFetch(isEdit ? `/rooms/${id}` : null);

    const handleSubmit = async (payload) => {
        if (isEdit) {
            await api.put(`/rooms/${id}`, payload);
        } else {
            await api.post("/rooms", payload);
        }
        navigate("/admin/rooms");
    };

    const handleCancel = () => navigate("/admin/rooms");

    return (
        <section>
            <div className="page-head">
                <h1 className="page-title">{isEdit ? "Sửa phòng chiếu" : "Thêm phòng chiếu"}</h1>
                <Link to="/admin/rooms" className="btn btn-ghost">
                    Quay lại danh sách
                </Link>
            </div>

            {isEdit && loading && <Loading />}
            {isEdit && error && <ErrorMessage message={error} />}
            {(!isEdit || data) && (
                <RoomForm
                    key={id ?? "new"}
                    initialValues={data?.room}
                    submitLabel={isEdit ? "Lưu thay đổi" : "Tạo phòng"}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                />
            )}
        </section>
    );
};

export default AdminRoomFormPage;
