import { useEffect, useMemo, useRef, useState } from "react";
import Input from "../common/Input";
import Select from "../common/Select";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import { formatDateTime, fromInputDateTime, parseInputDateTime, toInputDateTime } from "../../utils/format";

const toFormValues = (showtime) => ({
    movieId: showtime?.movie?._id ?? "",
    roomId: showtime?.room?._id ?? "",
    startTime: showtime ? toInputDateTime(showtime.startTime) : "",
    normalPrice: showtime ? String(showtime.normalPrice) : "80000",
    vipPrice: showtime ? String(showtime.vipPrice) : "120000"
});

const isValidPrice = (value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

const validate = ({ movieId, roomId, startTime, normalPrice, vipPrice }) => {
    const errors = {};

    if (!movieId) {
        errors.movieId = "Vui lòng chọn phim";
    }
    if (!roomId) {
        errors.roomId = "Vui lòng chọn phòng";
    }
    if (!startTime || Number.isNaN(parseInputDateTime(startTime).getTime())) {
        errors.startTime = "Vui lòng chọn giờ bắt đầu";
    }
    if (!isValidPrice(normalPrice)) {
        errors.normalPrice = "Giá ghế thường phải là số từ 0 trở lên";
    }
    if (!isValidPrice(vipPrice)) {
        errors.vipPrice = "Giá ghế VIP phải là số từ 0 trở lên";
    }

    return errors;
};

const ShowtimeForm = ({ initialValues, movies, rooms, submitLabel = "Lưu", onSubmit, onCancel }) => {
    const [values, setValues] = useState(() => toFormValues(initialValues));
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const movieSelectRef = useRef(null);
    
    useEffect(() => {
        movieSelectRef.current?.focus();
    }, []);


    const selectedMovie = movies.find(({ _id }) => _id === values.movieId);

    const endTime = useMemo(() => {
        if (!selectedMovie || !values.startTime) {
            return null;
        }
        const start = parseInputDateTime(values.startTime);
        if (Number.isNaN(start.getTime())) {
            return null;
        }
        return new Date(start.getTime() + selectedMovie.duration * 60000);
    }, [selectedMovie, values.startTime]);

    const handleChange = ({ target: { name, value } }) => {
        setValues((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const found = validate(values);
        setErrors(found);
        setFormError("");

        if (Object.keys(found).length > 0) {
            return;
        }

        setSubmitting(true);
        try {
            await onSubmit({
                movieId: values.movieId,
                roomId: values.roomId,
                startTime: fromInputDateTime(values.startTime),
                normalPrice: Number(values.normalPrice),
                vipPrice: Number(values.vipPrice)
            });
        } catch (error) {
            const data = error.response?.data;
            setErrors(data?.errors ?? {});
            setFormError(data?.errors ? "" : data?.message ?? "Không thể lưu, vui lòng thử lại");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form className="form-single" onSubmit={handleSubmit} noValidate>
            <Select
            label="Phim"
            ref={movieSelectRef}
            name="movieId" 
            value={values.movieId} 
            onChange={handleChange} 
            error={errors.movieId}>
                <option value="">Chọn phim</option>
                {movies.map(({ _id, title, duration }) => (
                    <option key={_id} value={_id}>
                        {title} ({duration} phút)
                    </option>
                ))}
            </Select>
            <Select
            label="Phòng chiếu"
            name="roomId"
            value={values.roomId}
            onChange={handleChange}
            error={errors.roomId}>
                <option value="">Chọn phòng</option>
                {rooms.map(({ _id, name }) => (
                    <option key={_id} value={_id}>
                        {name}
                    </option>
                ))}
            </Select>
            <Input
                label="Giờ bắt đầu (giờ Việt Nam)"
                name="startTime"
                type="datetime-local"
                value={values.startTime}
                onChange={handleChange}
                error={errors.startTime}
            />
            {endTime && <p className="hint">Dự kiến kết thúc: {formatDateTime(endTime)}</p>}
            <Input
                label="Giá ghế thường (đ)"
                name="normalPrice"
                type="number"
                min="0"
                step="1000"
                value={values.normalPrice}
                onChange={handleChange}
                error={errors.normalPrice}
            />
            <Input
                label="Giá ghế VIP (đ)"
                name="vipPrice"
                type="number"
                min="0"
                step="1000"
                value={values.vipPrice}
                onChange={handleChange}
                error={errors.vipPrice}
            />
            {formError && <ErrorMessage message={formError} />}
            <div className="form-actions">
                <Button type="submit" loading={submitting}>
                    {submitLabel}
                </Button>
                <Button variant="ghost" onClick={onCancel}>
                    Hủy
                </Button>
            </div>
        </form>
    );
};

export default ShowtimeForm;
