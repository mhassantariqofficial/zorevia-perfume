import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Loader from "../../components/Loader";
import PriceSummary from "../../components/PriceSummary";
import { useCart } from "../../context/CartContext";
import { getErrorMessage } from "../../services/api";
import { formatPrice, optimizeImage } from "../../utils/format";
import { FREE_DELIVERY_ABOVE, estimateDelivery } from "../../utils/pricing";
import usePageTitle from "../../hooks/usePageTitle";

const Cart = () => {
  usePageTitle("Your cart");

  const navigate = useNavigate();
  const { cart, loading, updateItem, removeItem } = useCart();
  const [busyId, setBusyId] = useState(null);

  const run = async (itemId, action) => {
    setBusyId(itemId);
    try {
      await action();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const changeQuantity = (item, quantity) =>
    run(item._id, () => updateItem(item._id, quantity));

  const handleRemove = (item) =>
    run(item._id, async () => {
      await removeItem(item._id);
      toast.success("Item removed");
    });

  if (loading) return <Loader className="min-h-[60vh]" />;

  if (cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <ShoppingBag size={48} className="mx-auto text-muted" />
        <h1 className="mt-4 text-4xl text-gold">Your cart is empty</h1>
        <p className="mt-3 text-muted">Looks like you have not added any perfume yet.</p>
        <Link to="/shop" className="btn-gold mt-8">
          Browse the collection
        </Link>
      </section>
    );
  }

  const delivery = estimateDelivery(cart.subtotal);
  const total = cart.subtotal + delivery;
  const remainingForFree = FREE_DELIVERY_ABOVE - cart.subtotal;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl text-gold sm:text-5xl">Your cart</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        {/* Items */}
        <div className="space-y-4 lg:col-span-2">
          {cart.items.map((item) => {
            const busy = busyId === item._id;
            return (
              <article
                key={item._id}
                className={`flex gap-4 rounded border bg-card p-4 ${
                  item.issue ? "border-red-400/50" : "border-line"
                } ${busy ? "opacity-60" : ""}`}
              >
                <Link
                  to={`/product/${item.product.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded bg-[#efeae0] sm:h-28 sm:w-28"
                >
                  <img
                    src={optimizeImage(item.product.image, 240)}
                    alt={item.product.name}
                    loading="lazy"
                    className="h-full w-full object-contain p-2"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.product.slug}`}
                        className="block truncate text-xl text-neutral-100 hover:text-gold"
                      >
                        {item.product.name}
                      </Link>
                      <p className="text-sm text-muted">
                        {item.size} ml &middot; {formatPrice(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      disabled={busy}
                      className="text-muted hover:text-red-400"
                      aria-label={`Remove ${item.product.name}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {item.issue && <p className="mt-1 text-sm text-red-400">{item.issue}</p>}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center rounded border border-line">
                      <button
                        type="button"
                        onClick={() =>
                          changeQuantity(item, Math.max(1, Math.min(item.quantity - 1, item.stock)))
                        }
                        disabled={busy || item.quantity <= 1 || item.stock === 0}
                        className="p-2 text-neutral-300 hover:text-gold disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, item.quantity + 1)}
                        disabled={busy || item.quantity >= item.stock}
                        className="p-2 text-neutral-300 hover:text-gold disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <p className="text-gold">{formatPrice(item.lineTotal)}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Summary */}
        <div>
          <PriceSummary itemsTotal={cart.subtotal} deliveryCharge={delivery} total={total}>
            {delivery > 0 && (
              <p className="mt-4 text-xs text-muted">
                Add {formatPrice(remainingForFree)} more to get free delivery.
              </p>
            )}
            <p className="mt-2 text-xs text-muted">Coupons can be applied at checkout.</p>

            {cart.hasIssues && (
              <p className="mt-4 text-sm text-red-400">
                Please fix the items marked in red before checkout.
              </p>
            )}

            <button
              type="button"
              onClick={() => navigate("/checkout")}
              disabled={cart.hasIssues}
              className="btn-gold mt-5 w-full"
            >
              Proceed to checkout
            </button>
            <Link to="/shop" className="mt-3 block text-center text-sm text-muted hover:text-gold">
              Continue shopping
            </Link>
          </PriceSummary>
        </div>
      </div>
    </section>
  );
};

export default Cart;