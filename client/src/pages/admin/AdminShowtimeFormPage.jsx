import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";
import useFetch from "../../hooks/useFetch";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/common/ErrorMessage";
import ShowtimeForm from "../../components/admin/ShowtimeForm";

const AdminShowtimeFormPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const moviesRequest = useFetch("/movies", { limit: 100 });
    const roomsRequest = useFetch("/rooms");
    const showtimeRequest = useFetch(isEdit ? `/showtimes/${id}` : null);

    const loading = moviesRequest.loading || roomsRequest.loading || showtimeRequest.loading;
    const error = moviesRequest.error || roomsRequest.error || showtimeRequest.error;
    const ready =
        !loading && !error && moviesRequest.data && roomsRequest.data && (!isEdit || showtimeRequest.data);

    const handleSubmit = async (payload) => {
        if (isEdit) {
            await api.put(`/showtimes/${id}`, payload);
        } else {
            await api.post("/showtimes", payload);
        }
        navigate("/admin/showtimes");
    };

    const handleCancel = () => navigate("/admin/showtimes");

    return (
        <section>
            <div className="page-head">
                <h1 className="page-title">{isEdit ? "Sửa suất chiếu" : "Thêm suất chiếu"}</h1>
                <Link to="/admin/showtimes" className="btn btn-ghost">
                    Quay lại danh sách
                </Link>
            </div>

            {loading && <Loading />}
            {error && <ErrorMessage message={error} />}
            {ready && (
                <ShowtimeForm
                    key={id ?? "new"}
                    initialValues={showtimeRequest.data?.showtime}
                    movies={moviesRequest.data.movies}
                    rooms={roomsRequest.data.rooms}
                    submitLabel={isEdit ? "Lưu thay đổi" : "Tạo suất chiếu"}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                />
            )}
        </section>
    );
};

export default AdminShowtimeFormPage;
