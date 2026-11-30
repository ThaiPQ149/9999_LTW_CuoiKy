import { useEffect, useRef, useState } from "react";
import Input from "../common/Input";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import SeatPreview from "./SeatPreview";
import { getRowLabels } from "../../utils/seatLayout";

const MAX_ROWS = 26;
const MAX_SEATS_PER_ROW = 30;

const toFormValues = ({ name = "", totalRows = 8, seatsPerRow = 10, vipRows = [] } = {}) => ({
    name,
    totalRows: String(totalRows),
    seatsPerRow: String(seatsPerRow),
    vipRows
});

const isValidCount = (value, max) => {
    const number = Number(value);
    return value !== "" && Number.isInteger(number) && number >= 1 && number <= max;
};

const validate = ({ name, totalRows, seatsPerRow }) => {
    const errors = {};

    if (!name.trim()) {
        errors.name = "Vui lòng nhập tên phòng";
    }
    if (!isValidCount(totalRows, MAX_ROWS)) {
        errors.totalRows = `Số hàng phải là số nguyên từ 1 đến ${MAX_ROWS}`;
    }
    if (!isValidCount(seatsPerRow, MAX_SEATS_PER_ROW)) {
        errors.seatsPerRow = `Số ghế mỗi hàng phải là số nguyên từ 1 đến ${MAX_SEATS_PER_ROW}`;
    }

    return errors;
};

const RoomForm = ({ initialValues, submitLabel = "Lưu", onSubmit, onCancel }) => {
    const [values, setValues] = useState(() => toFormValues(initialValues));
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const nameInputRef = useRef(null);
    useEffect(() => {
        nameInputRef.current?.focus();
    }, []);


    const rowsValid = isValidCount(values.totalRows, MAX_ROWS);
    const seatsValid = isValidCount(values.seatsPerRow, MAX_SEATS_PER_ROW);
    const rowLabels = rowsValid ? getRowLabels(Number(values.totalRows)) : [];

    const handleChange = ({ target: { name, value } }) => {
        setValues((prev) => {
            const next = { ...prev, [name]: value };

            if (name === "totalRows" && isValidCount(value, MAX_ROWS)) {
                const labels = getRowLabels(Number(value));
                return { ...next, vipRows: prev.vipRows.filter((row) => labels.includes(row)) };
            }

            return next;
        });
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const toggleVipRow = (row) => {
        setValues((prev) => ({
            ...prev,
            vipRows: prev.vipRows.includes(row)
                ? prev.vipRows.filter((item) => item !== row)
                : [...prev.vipRows, row]
        }));
        setErrors((prev) => ({ ...prev, vipRows: undefined }));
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
                name: values.name.trim(),
                totalRows: Number(values.totalRows),
                seatsPerRow: Number(values.seatsPerRow),
                vipRows: values.vipRows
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
        <form className="form-layout" onSubmit={handleSubmit} noValidate>
            <div className="form-panel">
                <Input
                    ref={nameInputRef}
                    label="Tên phòng"
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                    error={errors.name}
                    placeholder="Ví dụ: Phòng 3"
                />
                <Input
                    label="Số hàng ghế"
                    name="totalRows"
                    type="number"
                    min="1"
                    max={MAX_ROWS}
                    value={values.totalRows}
                    onChange={handleChange}
                    error={errors.totalRows}
                />
                <Input
                    label="Số ghế mỗi hàng"
                    name="seatsPerRow"
                    type="number"
                    min="1"
                    max={MAX_SEATS_PER_ROW}
                    value={values.seatsPerRow}
                    onChange={handleChange}
                    error={errors.seatsPerRow}
                />
                <fieldset className="fieldset-block">
                    <legend>Hàng VIP</legend>
                    {rowLabels.length === 0 ? (
                        <p className="muted">Nhập số hàng hợp lệ để chọn hàng VIP</p>
                    ) : (
                        <div className="chip-group">
                            {rowLabels.map((row) => (
                                <label key={row} className="chip">
                                    <input
                                        type="checkbox"
                                        checked={values.vipRows.includes(row)}
                                        onChange={() => toggleVipRow(row)}
                                    />
                                    Hàng {row}
                                </label>
                            ))}
                        </div>
                    )}
                    {errors.vipRows && (
                        <p className="field-error" role="alert">
                            {errors.vipRows}
                        </p>
                    )}
                </fieldset>
                {formError && <ErrorMessage message={formError} />}
                <div className="form-actions">
                    <Button type="submit" loading={submitting}>
                        {submitLabel}
                    </Button>
                    <Button variant="ghost" onClick={onCancel}>
                        Hủy
                    </Button>
                </div>
            </div>
            <div className="preview-panel">
                <h2>Xem trước sơ đồ ghế</h2>
                {rowsValid && seatsValid ? (
                    <SeatPreview
                        totalRows={Number(values.totalRows)}
                        seatsPerRow={Number(values.seatsPerRow)}
                        vipRows={values.vipRows}
                    />
                ) : (
                    <p className="muted">Nhập số hàng và số ghế hợp lệ để xem sơ đồ.</p>
                )}
            </div>
        </form>
    );
};

export default RoomForm;
