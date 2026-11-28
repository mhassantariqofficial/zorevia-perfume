import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import ProductGridSkeleton from "./ProductGridSkeleton";

const GRID = "grid-cols-2 lg:grid-cols-4";

const ProductSection = ({ title, subtitle, products, loading, viewAllTo }) => {
  if (!loading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          {subtitle && (
            <p className="text-xs uppercase tracking-[0.35em] text-muted">{subtitle}</p>
          )}
          <h2 className="mt-1 text-3xl text-gold sm:text-4xl">{title}</h2>
        </div>
        {viewAllTo && (
          <Link to={viewAllTo} className="text-sm text-neutral-300 hover:text-gold">
            View all
          </Link>
        )}
      </div>

      {loading ? (
        <ProductGridSkeleton count={4} className={GRID} />
      ) : (
        <div className={`grid gap-4 sm:gap-6 ${GRID}`}>
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
};

export default ProductSection;