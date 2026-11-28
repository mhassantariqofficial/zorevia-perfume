const STYLES = {
  Pending: "border-amber-400/30 bg-amber-400/15 text-amber-300",
  Confirmed: "border-sky-400/30 bg-sky-400/15 text-sky-300",
  Shipped: "border-indigo-400/30 bg-indigo-400/15 text-indigo-300",
  Delivered: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
  Cancelled: "border-red-400/30 bg-red-400/15 text-red-300",
  Paid: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
  Failed: "border-red-400/30 bg-red-400/15 text-red-300",
  Refunded: "border-neutral-400/30 bg-neutral-400/15 text-neutral-300",
};

const OrderStatusBadge = ({ status, prefix = "" }) => (
  <span
    className={`inline-block rounded border px-2 py-1 text-[11px] font-semibold uppercase tracking-wider ${
      STYLES[status] || STYLES.Pending
    }`}
  >
    {prefix}
    {status}
  </span>
);

export default OrderStatusBadge;