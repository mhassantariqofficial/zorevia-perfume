import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Heart, LayoutDashboard, LogOut, Menu, Package, ShoppingBag, User, UserCog, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const navLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const linkClass = ({ isActive }) =>
  `text-sm uppercase tracking-widest transition-colors ${
    isActive ? "text-gold" : "text-neutral-300 hover:text-gold"
  }`;

const dropdownItem =
  "flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-neutral-300 hover:bg-surface hover:text-gold";

const Badge = ({ count }) =>
  count > 0 ? (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
      {count > 99 ? "99+" : count}
    </span>
  ) : null;

const Navbar = () => {
  const { user, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const { products: wishlist } = useWishlist();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const closeAll = () => {
    setMenuOpen(false);
    setUserOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeAll();
    toast.success("Logged out");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          onClick={closeAll}
          className="font-serif text-2xl tracking-[0.3em] text-gold"
        >
          ZOREVIA
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 text-neutral-300 hover:text-gold"
          >
            <Heart size={20} />
            <Badge count={wishlist.length} />
          </Link>
          <Link
            to="/cart"
            aria-label="Cart"
            className="relative p-2 text-neutral-300 hover:text-gold"
          >
            <ShoppingBag size={20} />
            <Badge count={cart.itemCount} />
          </Link>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserOpen((open) => !open)}
                className="flex items-center gap-2 p-2 text-sm text-neutral-300 hover:text-gold"
                aria-label="Account menu"
              >
                <User size={20} />
                <span className="hidden max-w-24 truncate sm:inline">
                  {user.name.split(" ")[0]}
                </span>
              </button>

              {userOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded border border-line bg-card py-2 shadow-xl">
                  <Link to="/orders" onClick={closeAll} className={dropdownItem}>
                    <Package size={16} /> My orders
                  </Link>
                  <Link to="/profile" onClick={closeAll} className={dropdownItem}>
                    <UserCog size={16} /> Profile
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={closeAll} className={dropdownItem}>
                      <LayoutDashboard size={16} /> Admin dashboard
                    </Link>
                  )}
                  <button type="button" onClick={handleLogout} className={dropdownItem}>
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-outline px-4 py-2 text-xs">
              Login
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="p-2 text-neutral-300 hover:text-gold md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <nav className="flex flex-col gap-4 border-t border-line px-4 py-5 md:hidden">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={closeAll}
              className={linkClass}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
};

export default Navbar;