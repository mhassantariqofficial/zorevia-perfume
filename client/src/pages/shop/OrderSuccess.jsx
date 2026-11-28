import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock } from "lucide-react";
import Loader from "../../components/Loader";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import * as orderService from "../../services/orderService";
import * as paymentService from "../../services/paymentService";
import { getErrorMessage } from "../../services/api";
import { formatPrice } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const OrderSuccess = () => {
  usePageTitle("Order placed");

  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      let { order: found } = await orderService.fetchOrder(id);

      // Back from Stripe: ask the server to check the payment with Stripe
      if (
        found.paymentMethod === "Stripe" &&
        ["Pending", "Failed"].includes(found.paymentStatus) &&
        sessionId
      ) {
        try {
          found = (await paymentService.confirmPayment(id)).order;
        } catch {
          // the Stripe webhook may still confirm it
        }
      }

      setOrder(found);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, sessionId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader className="min-h-[60vh]" />;

  if (error || !order) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-4xl text-gold">Order not found</h1>
        <p className="mt-3 text-muted">{error}</p>
        <Link to="/orders" className="btn-gold mt-8">
          My orders
        </Link>
      </section>
    );
  }

  const isCard = order.paymentMethod === "Stripe";
  const paid = order.paymentStatus === "Paid";
  const awaitingPayment = isCard && !paid && order.orderStatus !== "Cancelled";
  const cancelled = order.orderStatus === "Cancelled";

  return (
    <section className="mx-auto max-w-2xl px-4 py-16 text-center">
      {awaitingPayment ? (
        <Clock size={56} className="mx-auto text-amber-400" />
      ) : (
        <CheckCircle2 size={56} className="mx-auto text-emerald-400" />
      )}

      <h1 className="mt-4 text-4xl text-gold sm:text-5xl">
        {cancelled
          ? "Order cancelled"
          : awaitingPayment
            ? "Confirming your payment"
            : "Thank you for your order"}
      </h1>

      <p className="mt-3 text-muted">
        {cancelled
          ? "This order was cancelled."
          : awaitingPayment
            ? "We have not received your card payment yet. If you already paid, it can take a few seconds."
            : isCard
              ? "Your payment was received. A confirmation email is on its way."
              : "Pay in cash when your order arrives. A confirmation email is on its way."}
      </p>

      <div className="mt-8 rounded border border-line bg-card p-6 text-left">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label">Order number</p>
            <p className="text-lg text-neutral-100">{order.orderNumber}</p>
          </div>
          <div className="flex gap-2">
            <OrderStatusBadge status={order.orderStatus} />
            <OrderStatusBadge status={order.paymentStatus} prefix="Payment: " />
          </div>
        </div>

        <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
          {order.items.map((item) => (
            <li key={`${item.product}-${item.size}`} className="flex justify-between gap-4">
              <span className="text-neutral-300">
                {item.name} ({item.size}ml) &times; {item.quantity}
              </span>
              <span>{formatPrice(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex justify-between border-t border-line pt-4 text-lg">
          <span>Total</span>
          <span className="text-gold">{formatPrice(order.totalAmount)}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-4">
        {awaitingPayment && (
          <button type="button" onClick={load} className="btn-outline">
            Check again
          </button>
        )}
        <Link to={`/orders/${order._id}`} className="btn-gold">
          View order
        </Link>
        <Link to="/shop" className="btn-outline">
          Continue shopping
        </Link>
      </div>
    </section>
  );
};

export default OrderSuccess;