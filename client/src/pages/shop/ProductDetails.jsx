import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import Loader from "../../components/Loader";
import StarRating from "../../components/StarRating";
import ProductCard from "../../components/ProductCard";
import ReviewSection from "../../components/ReviewSection";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { fetchProduct, fetchProducts } from "../../services/productService";
import { getErrorMessage } from "../../services/api";
import { capitalize, formatPrice, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const NOTE_GROUPS = [
  { key: "top", label: "Top notes" },
  { key: "middle", label: "Heart notes" },
  { key: "base", label: "Base notes" },
];

const stockLabel = (stock) => {
  if (stock === 0) return { text: "Out of stock", className: "text-red-400" };
  if (stock <= 5) return { text: `Only ${stock} left`, className: "text-amber-400" };
  return { text: "In stock", className: "text-emerald-400" };
};

const ProductDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { isWished, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [related, setRelated] = useState([]);
  const [adding, setAdding] = useState(false);

  usePageTitle(product?.name, product?.description?.slice(0, 150));

  const variants = useMemo(
    () => [...(product?.variants || [])].sort((a, b) => a.size - b.size),
    [product]
  );
  const selected = variants.find((v) => v.size === size);

  // Load the product
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setProduct(null);
    setActiveImage(0);
    setQuantity(1);

    fetchProduct(slug)
      .then((data) => {
        if (cancelled) return;
        const sorted = [...data.product.variants].sort((a, b) => a.size - b.size);
        const firstAvailable = sorted.find((v) => v.stock > 0) || sorted[0];
        setProduct(data.product);
        setSize(firstAvailable?.size ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError({ status: err.response?.status, message: getErrorMessage(err) });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Related products (same fragrance family)
  useEffect(() => {
    if (!product) return;
    let cancelled = false;

    fetchProducts({ family: product.family, limit: 5 })
      .then((data) => {
        if (cancelled) return;
        setRelated(data.products.filter((p) => p._id !== product._id).slice(0, 4));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [product]);

  // After a review is added or deleted, the average rating changes
  const reloadProduct = useCallback(() => {
    fetchProduct(slug)
      .then((data) => setProduct(data.product))
      .catch(() => {});
  }, [slug]);

  const requireLogin = (message) => {
    toast(message);
    navigate("/login", { state: { from: location } });
  };

  const selectSize = (newSize) => {
    setSize(newSize);
    setQuantity(1);
  };

  const maxQuantity = selected ? Math.min(selected.stock, 10) : 1;

  const handleAddToCart = async () => {
    if (!isAuthenticated) return requireLogin("Please login to add items to your cart");
    if (!selected || selected.stock === 0) return;

    setAdding(true);
    try {
      await addItem({ productId: product._id, size, quantity });
      toast.success(`${product.name} (${size}ml) added to cart`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) return requireLogin("Please login to use your wishlist");

    try {
      const added = await toggleWishlist(product._id);
      toast.success(added ? "Added to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader className="min-h-[70vh]" />;

  if (error || !product) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-4xl text-gold">
          {error?.status === 404 ? "Perfume not found" : "Something went wrong"}
        </h1>
        <p className="mt-3 text-muted">
          {error?.status === 404
            ? "This perfume does not exist or is no longer available."
            : error?.message}
        </p>
        <Link to="/shop" className="btn-gold mt-8">
          Back to shop
        </Link>
      </section>
    );
  }

  const wished = isWished(product._id);
  const status = selected ? stockLabel(selected.stock) : null;
  const hasNotes = NOTE_GROUPS.some((g) => product.notes?.[g.key]?.length > 0);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav className="mb-6 text-xs text-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/shop" className="hover:text-gold">Shop</Link>
        <span className="mx-2">/</span>
        <span className="text-neutral-300">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded border border-line bg-[#efeae0]">
            <img
              src={optimizeImage(product.images[activeImage]?.url, 900)}
              alt={product.name}
              className="h-full w-full object-contain p-6"
            />
          </div>

          {product.images.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {product.images.map((image, index) => (
                <button
                  key={image.public_id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`Show image ${index + 1}`}
                  className={`h-20 w-20 overflow-hidden rounded border bg-[#efeae0] ${
                    index === activeImage ? "border-gold" : "border-line hover:border-gold"
                  }`}
                >
                  <img
                    src={optimizeImage(image.url, 160)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted">
            {product.brand} &middot; {capitalize(product.family)}
          </p>
          <h1 className="mt-2 text-4xl text-neutral-100 sm:text-5xl">{product.name}</h1>

          <div className="mt-3">
            <StarRating value={product.ratingAvg} count={product.ratingCount} size={16} />
          </div>

          <p className="mt-5 text-3xl text-gold">{formatPrice(selected?.price)}</p>
          {status && <p className={`mt-1 text-sm ${status.className}`}>{status.text}</p>}

          <p className="mt-5 whitespace-pre-line text-neutral-300">{product.description}</p>

          {/* Sizes */}
          <div className="mt-7">
            <p className="label">Size</p>
            <div className="flex flex-wrap gap-3">
              {variants.map((variant) => {
                const outOfStock = variant.stock === 0;
                const active = variant.size === size;
                return (
                  <button
                    key={variant.size}
                    type="button"
                    onClick={() => selectSize(variant.size)}
                    className={`rounded border px-5 py-3 text-left text-sm transition ${
                      active
                        ? "border-gold bg-gold/10 text-gold"
                        : "border-line text-neutral-300 hover:border-gold"
                    } ${outOfStock ? "opacity-50" : ""}`}
                  >
                    <span className="block font-semibold">{variant.size} ml</span>
                    <span className="block text-xs text-muted">
                      {outOfStock ? "Out of stock" : formatPrice(variant.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity and buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded border border-line">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="p-3 text-neutral-300 hover:text-gold disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus size={16} />
              </button>
              <span className="w-10 text-center text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                disabled={!selected || quantity >= maxQuantity}
                className="p-3 text-neutral-300 hover:text-gold disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={adding || !selected || selected.stock === 0}
              className="btn-gold flex-1 sm:flex-none"
            >
              <ShoppingBag size={18} />
              {selected?.stock === 0 ? "Out of stock" : adding ? "Adding..." : "Add to cart"}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
              className={`rounded border p-3 transition ${
                wished
                  ? "border-gold text-gold"
                  : "border-line text-neutral-300 hover:border-gold hover:text-gold"
              }`}
            >
              <Heart size={20} className={wished ? "fill-gold" : ""} />
            </button>
          </div>

          {/* Fragrance notes */}
          {hasNotes && (
            <div className="mt-10 border-t border-line pt-6">
              <h2 className="text-2xl text-gold">Fragrance notes</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {NOTE_GROUPS.map(({ key, label }) =>
                  product.notes?.[key]?.length ? (
                    <div key={key} className="rounded border border-line bg-card p-4">
                      <p className="label">{label}</p>
                      <p className="text-sm text-neutral-200">{product.notes[key].join(", ")}</p>
                    </div>
                  ) : null
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <ReviewSection slug={slug} onChanged={reloadProduct} />

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-16 border-t border-line pt-12">
          <h2 className="text-3xl text-gold">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default ProductDetails;