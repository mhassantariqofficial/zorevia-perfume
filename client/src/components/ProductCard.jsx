import { Link } from "react-router-dom";
import StarRating from "./StarRating";
import { capitalize, formatPrice, optimizeImage } from "../utils/format";

const ProductCard = ({ product }) => {
  const outOfStock = product.stockStatus === "Out of stock";

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group block overflow-hidden rounded border border-line bg-card transition hover:border-gold"
    >
      <div className="relative aspect-square overflow-hidden bg-[#efeae0]">
        <img
          src={optimizeImage(product.images?.[0]?.url, 600)}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105 ${
            outOfStock ? "opacity-50" : ""
          }`}
        />

        {product.stockStatus !== "In stock" && (
          <span
            className={`absolute left-3 top-3 rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-widest ${
              outOfStock ? "bg-red-500 text-white" : "bg-amber-400 text-ink"
            }`}
          >
            {product.stockStatus}
          </span>
        )}
      </div>

      <div className="space-y-2 p-4">
        <p className="text-[11px] uppercase tracking-[0.25em] text-muted">
          {capitalize(product.family)}
        </p>
        <h3 className="text-xl leading-tight text-neutral-100">{product.name}</h3>
        <StarRating value={product.ratingAvg} count={product.ratingCount} />
        <p className="text-sm text-gold">From {formatPrice(product.startingPrice)}</p>
      </div>
    </Link>
  );
};

export default ProductCard;