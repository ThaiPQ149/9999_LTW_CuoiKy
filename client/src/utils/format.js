const VN_TIMEZONE = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const formatDateTime = (value) =>
    new Date(value).toLocaleString("vi-VN", {
        timeZone: VN_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });

export const formatCurrency = (value) => `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export const formatDay = (value) => value.split("-").reverse().join("/");

export const toInputDateTime = (value) =>
    new Date(new Date(value).getTime() + VN_OFFSET_MS).toISOString().slice(0, 16);

export const parseInputDateTime = (value) => new Date(`${value}:00+07:00`);

export const fromInputDateTime = (value) => parseInputDateTime(value).toISOString();
