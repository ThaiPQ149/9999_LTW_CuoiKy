import Modal from "../common/Modal";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";

const ConfirmModal = ({ open, title, message, confirmText = "Xác nhận", loading, error, onConfirm, onCancel }) => (
    <Modal open={open} title={title} onClose={onCancel}>
        <p>{message}</p>
        {error && <ErrorMessage message={error} />}
        <div className="form-actions">
            <Button variant="danger" loading={loading} onClick={onConfirm}>
                {confirmText}
            </Button>
            <Button variant="ghost" onClick={onCancel}>
                Hủy
            </Button>
        </div>
    </Modal>
);

export default ConfirmModal;
