import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Heart } from "lucide-react";
import Loader from "../../components/Loader";
import ProductCard from "../../components/ProductCard";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { getErrorMessage } from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

const Wishlist = () => {
  usePageTitle("My wishlist");

  const { products, loading, toggleWishlist } = useWishlist();
  const { addItem } = useCart();
  const [busyId, setBusyId] = useState(null);

  // Adds the cheapest size that is in stock, then removes the perfume from the wishlist
  const moveToCart = async (product) => {
    const variant = product.variants
      .filter((v) => v.stock > 0)
      .sort((a, b) => a.price - b.price)[0];

    if (!variant) return toast.error("This perfume is out of stock");

    setBusyId(product._id);
    try {
      await addItem({ productId: product._id, size: variant.size, quantity: 1 });
      await toggleWishlist(product._id);
      toast.success(`${product.name} (${variant.size}ml) moved to cart`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (product) => {
    setBusyId(product._id);
    try {
      await toggleWishlist(product._id);
      toast.success("Removed from wishlist");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  if (loading && products.length === 0) return <Loader className="min-h-[60vh]" />;

  if (products.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <Heart size={48} className="mx-auto text-muted" />
        <h1 className="mt-4 text-4xl text-gold">Your wishlist is empty</h1>
        <p className="mt-3 text-muted">Tap the heart on a perfume to save it here.</p>
        <Link to="/shop" className="btn-gold mt-8">
          Browse the collection
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl text-gold sm:text-5xl">My wishlist</h1>
      <p className="mt-2 text-sm text-muted">
        {products.length} saved {products.length === 1 ? "perfume" : "perfumes"}
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {products.map((product) => {
          const busy = busyId === product._id;
          const soldOut = product.stockStatus === "Out of stock";
          return (
            <div key={product._id}>
              <ProductCard product={product} />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => moveToCart(product)}
                  disabled={busy || soldOut}
                  className="btn-gold flex-1 px-3 py-2 text-[11px]"
                >
                  Move to cart
                </button>
                <button
                  type="button"
                  onClick={() => remove(product)}
                  disabled={busy}
                  className="btn-outline px-3 py-2 text-[11px]"
                >
                  Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Wishlist;