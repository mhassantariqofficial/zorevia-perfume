import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Check } from "lucide-react";
import Loader from "../../components/Loader";
import PriceSummary from "../../components/PriceSummary";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import * as orderService from "../../services/orderService";
import * as paymentService from "../../services/paymentService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const TIMELINE = ["Pending", "Confirmed", "Shipped", "Delivered"];

const OrderDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const paymentCancelled = searchParams.get("payment") === "cancelled";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

  usePageTitle(order ? `Order ${order.orderNumber}` : "Order details");

  const load = useCallback(async () => {
    try {
      const data = await orderService.fetchOrder(id);
      setOrder(data.order);
    } catch (error) {
      if (error.response?.status === 404 || error.response?.status === 400) setNotFound(true);
      else toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (!window.confirm("Cancel this order?")) return;
    setBusy(true);
    try {
      await orderService.cancelOrder(id);
      toast.success("Order cancelled");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handlePayNow = async () => {
    setBusy(true);
    try {
      const data = await paymentService.payForOrder(id);
      window.location.href = data.checkoutUrl;
    } catch (error) {
      toast.error(getErrorMessage(error));
      await load();
      setBusy(false);
    }
  };

  if (loading) return <Loader className="min-h-[60vh]" />;

  if (notFound || !order) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-4xl text-gold">Order not found</h1>
        <Link to="/orders" className="btn-gold mt-8">
          My orders
        </Link>
      </section>
    );
  }

  const isCard = order.paymentMethod === "Stripe";
  const cancelled = order.orderStatus === "Cancelled";
  const canCancel = order.orderStatus === "Pending";
  const canPayNow = isCard && order.paymentStatus === "Pending" && order.orderStatus === "Pending";
  const currentIndex = TIMELINE.indexOf(order.orderStatus);
  const address = order.shippingAddress;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/orders" className="text-sm text-muted hover:text-gold">
        &larr; Back to my orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl text-gold sm:text-4xl">{order.orderNumber}</h1>
          <p className="text-sm text-muted">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.orderStatus} />
          <OrderStatusBadge status={order.paymentStatus} prefix="Payment: " />
        </div>
      </div>

      {paymentCancelled && canPayNow && (
        <div className="mt-6 rounded border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-200">
          Your payment was not completed. You can pay now, or cancel the order.
        </div>
      )}

      {/* Progress */}
      <div className="mt-8 rounded border border-line bg-card p-6">
        {cancelled ? (
          <p className="text-red-300">
            This order was cancelled
            {order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ""}.
            {order.paymentStatus === "Refunded" && " Your card payment has been refunded."}
          </p>
        ) : (
          <ol className="flex">
            {TIMELINE.map((label, index) => (
              <li key={label} className="flex flex-1 flex-col items-center text-center">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm ${
                    index <= currentIndex
                      ? "border-gold bg-gold text-ink"
                      : "border-line text-muted"
                  }`}
                >
                  {index < currentIndex ? <Check size={16} /> : index + 1}
                </span>
                <span
                  className={`mt-2 text-xs ${index <= currentIndex ? "text-gold" : "text-muted"}`}
                >
                  {label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={`${item.product}-${item.size}`}
                className="flex items-center gap-4 rounded border border-line bg-card p-3"
              >
                <Link
                  to={`/product/${item.product}`}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded bg-[#efeae0]"
                >
                  <img
                    src={optimizeImage(item.image, 200)}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-contain p-1"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${item.product}`}
                    className="block truncate text-lg text-neutral-100 hover:text-gold"
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm text-muted">
                    {item.size} ml &middot; {formatPrice(item.price)} &times; {item.quantity}
                  </p>
                  {order.orderStatus === "Delivered" && (
                    <Link
                      to={`/product/${item.product}`}
                      className="text-xs text-gold hover:underline"
                    >
                      Write a review
                    </Link>
                  )}
                </div>
                <p className="text-gold">{formatPrice(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>

          {/* Address and payment */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded border border-line bg-card p-5">
              <p className="label">Delivery address</p>
              <p className="text-neutral-100">{address.fullName}</p>
              <p className="text-sm text-muted">{address.phone}</p>
              <p className="mt-1 text-sm text-muted">
                {address.street}, {address.city}
                {address.state ? `, ${address.state}` : ""} {address.postalCode}
              </p>
              <p className="text-sm text-muted">{address.country}</p>
            </div>
            <div className="rounded border border-line bg-card p-5">
              <p className="label">Payment</p>
              <p className="text-neutral-100">
                {isCard ? "Card payment (Stripe)" : "Cash on Delivery"}
              </p>
              {order.paidAt && (
                <p className="mt-1 text-sm text-muted">Paid on {formatDate(order.paidAt)}</p>
              )}
            </div>
          </div>
        </div>

        {/* Summary and actions */}
        <div>
          <PriceSummary
            itemsTotal={order.itemsTotal}
            discountAmount={order.discountAmount}
            couponCode={order.couponCode}
            deliveryCharge={order.deliveryCharge}
            total={order.totalAmount}
          >
            {(canPayNow || canCancel) && (
              <div className="mt-5 space-y-3">
                {canPayNow && (
                  <button type="button" onClick={handlePayNow} disabled={busy} className="btn-gold w-full">
                    Pay now
                  </button>
                )}
                {canCancel && (
                  <button type="button" onClick={handleCancel} disabled={busy} className="btn-outline w-full">
                    Cancel order
                  </button>
                )}
              </div>
            )}
          </PriceSummary>
        </div>
      </div>
    </section>
  );
};

export default OrderDetails;