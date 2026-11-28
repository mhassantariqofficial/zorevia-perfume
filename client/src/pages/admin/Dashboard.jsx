import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Loader from "../../components/Loader";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import { fetchStats } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const CHART_HEIGHT = 128;

const StatCard = ({ label, value, note }) => (
  <div className="rounded border border-line bg-card p-5">
    <p className="label">{label}</p>
    <p className="font-serif text-3xl text-gold">{value}</p>
    {note && <p className="mt-1 text-xs text-muted">{note}</p>}
  </div>
);

const Panel = ({ title, children }) => (
  <div className="rounded border border-line bg-card p-5">
    <h2 className="text-xl text-neutral-100">{title}</h2>
    <div className="mt-4">{children}</div>
  </div>
);

const dayLabel = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const Dashboard = () => {
  usePageTitle("Admin dashboard");

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStats()
      .then((data) => setStats(data.stats))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <p className="text-red-400">{error}</p>;

  const maxAmount = Math.max(...stats.last7Days.map((d) => d.amount), 1);

  return (
    <div className="space-y-8">
      <h1 className="text-4xl text-gold">Dashboard</h1>

      {/* Numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total sales"
          value={formatPrice(stats.totalSales)}
          note={`${stats.paidOrders} paid ${stats.paidOrders === 1 ? "order" : "orders"}`}
        />
        <StatCard
          label="Total orders"
          value={stats.totalOrders}
          note={`${stats.ordersByStatus.Pending} pending`}
        />
        <StatCard
          label="New customers"
          value={stats.newCustomers}
          note={`Last 30 days (${stats.totalCustomers} total)`}
        />
        <StatCard
          label="Low stock"
          value={stats.lowStockCount}
          note={`Sizes with 5 or fewer left (${stats.totalProducts} products)`}
        />
      </div>

      {/* Orders by status */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(stats.ordersByStatus).map(([status, count]) => (
          <Link
            key={status}
            to={`/admin/orders?status=${status}`}
            className="flex items-center gap-3 rounded border border-line bg-card px-4 py-3 hover:border-gold"
          >
            <OrderStatusBadge status={status} />
            <span className="text-lg text-neutral-100">{count}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart */}
        <div className="lg:col-span-2">
          <Panel title="Last 7 days">
            <div className="flex items-end gap-3" style={{ height: CHART_HEIGHT + 24 }}>
              {stats.last7Days.map((day) => {
                const barHeight = day.amount > 0
                  ? Math.max(4, Math.round((day.amount / maxAmount) * CHART_HEIGHT))
                  : 0;
                return (
                  <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-2">
                    <div
                      className="w-full rounded-t bg-gold/80"
                      style={{ height: barHeight }}
                      title={`${dayLabel(day.date)}: ${day.orders} orders, ${formatPrice(day.amount)}`}
                    />
                    <span className="text-[10px] text-muted">{dayLabel(day.date)}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted">
              Order value per day (cancelled orders not counted). Hover a bar for details.
            </p>
          </Panel>
        </div>

        {/* Top selling */}
        <Panel title="Top selling">
          {stats.topSelling.length === 0 ? (
            <p className="text-sm text-muted">No sales yet.</p>
          ) : (
            <ul className="space-y-3">
              {stats.topSelling.map((item) => (
                <li key={item._id}>
                  <Link
                    to={`/admin/products/${item._id}/edit`}
                    className="flex items-center gap-3 hover:text-gold"
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-[#efeae0]">
                      {item.image && (
                        <img
                          src={optimizeImage(item.image, 100)}
                          alt=""
                          className="h-full w-full object-contain p-1"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{item.name}</p>
                      <p className="text-xs text-muted">{formatPrice(item.revenue)}</p>
                    </div>
                    <span className="text-sm text-gold">{item.sold} sold</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Low stock */}
        <Panel title="Low stock">
          {stats.lowStock.length === 0 ? (
            <p className="text-sm text-muted">All sizes have enough stock.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {stats.lowStock.map((item) => (
                <li key={`${item._id}-${item.size}`}>
                  <Link
                    to={`/admin/products/${item._id}/edit`}
                    className="flex items-center justify-between py-2 hover:text-gold"
                  >
                    <span>
                      {item.name} <span className="text-muted">({item.size}ml)</span>
                    </span>
                    <span className={item.stock === 0 ? "text-red-400" : "text-amber-400"}>
                      {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Recent orders */}
        <Panel title="Recent orders">
          {stats.recentOrders.length === 0 ? (
            <p className="text-sm text-muted">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {stats.recentOrders.map((order) => (
                <li key={order._id}>
                  <Link
                    to={`/admin/orders/${order._id}`}
                    className="flex items-center justify-between gap-3 py-2 hover:text-gold"
                  >
                    <div className="min-w-0">
                      <p className="truncate">{order.orderNumber}</p>
                      <p className="truncate text-xs text-muted">
                        {order.user?.name || "Deleted user"} &middot; {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <OrderStatusBadge status={order.orderStatus} />
                      <span className="text-gold">{formatPrice(order.totalAmount)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
};

export default Dashboard;