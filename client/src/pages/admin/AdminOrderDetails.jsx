import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import Loader from "../../components/Loader";
import PriceSummary from "../../components/PriceSummary";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import * as orderService from "../../services/orderService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

// Must match STATUS_TRANSITIONS in server/utils/orderConfig.js
const TRANSITIONS = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

const AdminOrderDetails = () => {
  const { id } = useParams();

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
      if ([400, 404].includes(error.response?.status)) setNotFound(true);
      else toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (status) => {
    if (status === "Cancelled") {
      const refundNote =
        order.paymentMethod === "Stripe" && order.paymentStatus === "Paid"
          ? " The card payment will be refunded."
          : "";
      if (!window.confirm(`Cancel this order? Stock will be put back.${refundNote}`)) return;
    }

    setBusy(true);
    try {
      await orderService.updateOrderStatus(id, status);
      toast.success(`Order marked as ${status}`);
      await load(); // reload so the customer details stay filled in
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;

  if (notFound || !order) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-3xl text-gold">Order not found</h1>
        <Link to="/admin/orders" className="btn-gold mt-6">
          Back to orders
        </Link>
      </div>
    );
  }

  const next = TRANSITIONS[order.orderStatus];
  const waitingForCard =
    order.paymentMethod === "Stripe" && order.paymentStatus !== "Paid";
  const address = order.shippingAddress;

  return (
    <div>
      <Link to="/admin/orders" className="text-sm text-muted hover:text-gold">
        &larr; Back to orders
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

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={`${item.product}-${item.size}`}
                className="flex items-center gap-4 rounded border border-line bg-card p-3"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-[#efeae0]">
                  <img
                    src={optimizeImage(item.image, 160)}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-contain p-1"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-neutral-100">{item.name}</p>
                  <p className="text-sm text-muted">
                    {item.size} ml &middot; {formatPrice(item.price)} &times; {item.quantity}
                  </p>
                </div>
                <p className="text-gold">{formatPrice(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Customer */}
            <div className="rounded border border-line bg-card p-5">
              <p className="label">Customer</p>
              <p className="text-neutral-100">{order.user?.name || "Deleted user"}</p>
              <p className="text-sm text-muted">{order.user?.email}</p>
              {order.user?.phone && <p className="text-sm text-muted">{order.user.phone}</p>}
            </div>

            {/* Address */}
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
          </div>

          <div className="rounded border border-line bg-card p-5 text-sm">
            <p className="label">Payment</p>
            <p className="text-neutral-100">
              {order.paymentMethod === "Stripe" ? "Card payment (Stripe)" : "Cash on Delivery"}
            </p>
            {order.paidAt && <p className="text-muted">Paid on {formatDate(order.paidAt)}</p>}
            {order.deliveredAt && (
              <p className="text-muted">Delivered on {formatDate(order.deliveredAt)}</p>
            )}
            {order.cancelledAt && (
              <p className="text-muted">Cancelled on {formatDate(order.cancelledAt)}</p>
            )}
          </div>
        </div>

        {/* Summary and status buttons */}
        <div>
          <PriceSummary
            itemsTotal={order.itemsTotal}
            discountAmount={order.discountAmount}
            couponCode={order.couponCode}
            deliveryCharge={order.deliveryCharge}
            total={order.totalAmount}
          >
            <div className="mt-5 border-t border-line pt-5">
              <p className="label">Update status</p>

              {next.length === 0 ? (
                <p className="text-sm text-muted">
                  This order is {order.orderStatus.toLowerCase()}, so its status can no longer
                  change.
                </p>
              ) : (
                <div className="space-y-3">
                  {next.map((status) => {
                    const isCancel = status === "Cancelled";
                    const blocked = waitingForCard && !isCancel;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => changeStatus(status)}
                        disabled={busy || blocked}
                        className={`w-full ${isCancel ? "btn-outline" : "btn-gold"}`}
                      >
                        {isCancel ? "Cancel order" : `Mark as ${status}`}
                      </button>
                    );
                  })}
                  {waitingForCard && (
                    <p className="text-xs text-amber-300">
                      Waiting for the card payment, so the order cannot move forward yet.
                    </p>
                  )}
                  {order.paymentMethod === "COD" && next.includes("Delivered") && (
                    <p className="text-xs text-muted">
                      Marking a COD order as delivered also marks the payment as paid.
                    </p>
                  )}
                </div>
              )}
            </div>
          </PriceSummary>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetails;