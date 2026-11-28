import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import * as orderService from "../../services/orderService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const MyOrders = () => {
  usePageTitle("My orders");

  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(parseInt(searchParams.get("page")) || 1, 1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    orderService
      .fetchMyOrders({ page, limit: 8 })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  const changePage = (newPage) => {
    setSearchParams(newPage > 1 ? { page: newPage } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl text-gold sm:text-5xl">My orders</h1>

      {loading ? (
        <Loader />
      ) : error ? (
        <p className="mt-8 text-red-400">{error}</p>
      ) : data.orders.length === 0 ? (
        <div className="mt-8 rounded border border-line bg-card p-10 text-center">
          <h2 className="text-2xl text-gold">No orders yet</h2>
          <p className="mt-2 text-muted">When you place an order, it will show up here.</p>
          <Link to="/shop" className="btn-gold mt-6">
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-8 space-y-4">
            {data.orders.map((order) => (
              <Link
                key={order._id}
                to={`/orders/${order._id}`}
                className="block rounded border border-line bg-card p-5 transition hover:border-gold"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg text-neutral-100">{order.orderNumber}</p>
                    <p className="text-xs text-muted">Placed on {formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <OrderStatusBadge status={order.orderStatus} />
                    <OrderStatusBadge status={order.paymentStatus} prefix="Payment: " />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {order.items.slice(0, 3).map((item) => (
                      <div
                        key={`${item.product}-${item.size}`}
                        className="h-12 w-12 overflow-hidden rounded bg-[#efeae0]"
                      >
                        <img
                          src={optimizeImage(item.image, 120)}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-contain p-1"
                        />
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <span className="text-sm text-muted">+{order.items.length - 3} more</span>
                    )}
                  </div>
                  <p className="text-gold">{formatPrice(order.totalAmount)}</p>
                </div>
              </Link>
            ))}
          </div>

          <Pagination page={data.page} pages={data.pages} onChange={changePage} />
        </>
      )}
    </section>
  );
};

export default MyOrders;