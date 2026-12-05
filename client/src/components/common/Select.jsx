import { useId } from "react";

const Select = ({ label, error, id, children, ...rest }) => {
    const generatedId = useId();
    const selectId = id || generatedId;

    return (
        <div className="field">
            <label htmlFor={selectId}>{label}</label>
            <select
                id={selectId}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${selectId}-error` : undefined}
                {...rest}
            >
                {children}
            </select>
            {error && (
                <p id={`${selectId}-error`} className="field-error" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
};

export default Select;
