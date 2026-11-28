import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import * as orderService from "../../services/orderService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

const Orders = () => {
  usePageTitle("Admin orders");

  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const search = searchParams.get("search") || "";
  const page = Math.max(parseInt(searchParams.get("page")) || 1, 1);

  const [searchText, setSearchText] = useState(search);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    orderService
      .fetchAllOrders({ status: status || undefined, search: search || undefined, page, limit: 15 })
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
  }, [status, search, page]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) next.set(key, String(value));
      else next.delete(key);
    });
    if (!("page" in updates)) next.delete("page");
    setSearchParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateParams({ search: searchText.trim() });
  };

  const tabClass = (active) =>
    `shrink-0 rounded px-4 py-2 text-sm transition ${
      active ? "bg-gold text-ink" : "border border-line text-neutral-300 hover:border-gold"
    }`;

  return (
    <div>
      <h1 className="text-4xl text-gold">Orders</h1>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        <button type="button" onClick={() => updateParams({ status: "" })} className={tabClass(!status)}>
          All
        </button>
        {STATUSES.map((s) => (
          <button key={s} type="button" onClick={() => updateParams({ status: s })} className={tabClass(status === s)}>
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={handleSearch} className="relative mt-4 max-w-sm">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search by order number (press Enter)"
          className="input pl-11"
          aria-label="Search orders"
        />
      </form>

      {loading ? (
        <Loader />
      ) : error ? (
        <p className="mt-8 text-red-400">{error}</p>
      ) : data.orders.length === 0 ? (
        <p className="mt-8 text-muted">No orders found.</p>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted">{data.total} orders</p>
          <div className="mt-3 overflow-x-auto rounded border border-line">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-surface text-xs uppercase tracking-widest text-muted">
                <tr>
                  <th className="p-3">Order</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Payment</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-card">
                {data.orders.map((order) => (
                  <tr key={order._id} className="hover:bg-surface">
                    <td className="p-3">
                      <Link to={`/admin/orders/${order._id}`} className="text-gold hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-muted">{order.items.length} item(s)</p>
                    </td>
                    <td className="p-3">
                      <p className="text-neutral-100">{order.user?.name || "Deleted user"}</p>
                      <p className="text-xs text-muted">{order.user?.email}</p>
                    </td>
                    <td className="p-3 text-muted">{formatDate(order.createdAt)}</td>
                    <td className="p-3">
                      <p className="mb-1 text-xs text-muted">{order.paymentMethod}</p>
                      <OrderStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="p-3">
                      <OrderStatusBadge status={order.orderStatus} />
                    </td>
                    <td className="p-3 text-right text-gold">{formatPrice(order.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={data.page}
            pages={data.pages}
            onChange={(p) => {
              updateParams({ page: p });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
};

export default Orders;