import { formatPrice } from "../utils/format";

const Row = ({ label, value, className = "" }) => (
  <div className={`flex justify-between ${className}`}>
    <span className="text-muted">{label}</span>
    <span>{value}</span>
  </div>
);

const PriceSummary = ({
  itemsTotal,
  discountAmount = 0,
  couponCode,
  deliveryCharge,
  total,
  children,
}) => (
  <div className="rounded border border-line bg-card p-6">
    <h2 className="text-2xl text-gold">Order summary</h2>

    <div className="mt-4 space-y-3 text-sm">
      <Row label="Subtotal" value={formatPrice(itemsTotal)} />
      {discountAmount > 0 && (
        <Row
          label={`Discount${couponCode ? ` (${couponCode})` : ""}`}
          value={`- ${formatPrice(discountAmount)}`}
          className="text-emerald-400"
        />
      )}
      <Row label="Delivery" value={deliveryCharge === 0 ? "Free" : formatPrice(deliveryCharge)} />
    </div>

    <div className="mt-4 flex justify-between border-t border-line pt-4 text-lg">
      <span>Total</span>
      <span className="text-gold">{formatPrice(total)}</span>
    </div>

    {children}
  </div>
);

export default PriceSummary;