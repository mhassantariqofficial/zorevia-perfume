import { NavLink, Outlet } from "react-router-dom";
import { Boxes, LayoutDashboard, Package, Tag, Users } from "lucide-react";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Products", icon: Boxes },
  { to: "/admin/orders", label: "Orders", icon: Package },
  { to: "/admin/coupons", label: "Coupons", icon: Tag },
  { to: "/admin/customers", label: "Customers", icon: Users },
];

const AdminLayout = () => (
  <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <p className="text-xs uppercase tracking-[0.35em] text-muted">Admin</p>

    <nav className="mt-3 flex gap-2 overflow-x-auto border-b border-line pb-3">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex shrink-0 items-center gap-2 rounded px-4 py-2 text-sm transition ${
              isActive ? "bg-gold text-ink" : "text-neutral-300 hover:text-gold"
            }`
          }
        >
          <Icon size={16} />
          {label}
        </NavLink>
      ))}
    </nav>

    <div className="mt-8">
      <Outlet />
    </div>
  </section>
);

export default AdminLayout;