import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductSection from "../../components/ProductSection";
import { fetchBestSellers, fetchProducts } from "../../services/productService";
import { capitalize } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";
import heroImage from "../../assets/hero-golden.png";

const FAMILIES = ["fresh", "woody", "oud", "spicy", "aquatic", "amber"];

const Home = () => {
  usePageTitle(null, "Zorevia Perfume - premium men's fragrances. The essence of elegance.");

  const [featured, setFeatured] = useState([]);
  const [newest, setNewest] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchProducts({ featured: "true", limit: 4 }),
      fetchProducts({ sort: "newest", limit: 4 }),
      fetchBestSellers(4),
    ])
      .then(([f, n, b]) => {
        if (cancelled) return;
        setFeatured(f.products);
        setNewest(n.products);
        setBestSellers(b.products);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-muted">The essence of elegance</p>
          <h1 className="mt-4 text-5xl leading-tight text-neutral-100 sm:text-7xl">
            Find your <span className="text-gold">signature</span> scent
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-neutral-400">
            Premium men&rsquo;s fragrances, from fresh and aquatic to deep woods and rich oud,
            crafted to leave a lasting impression.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link to="/shop" className="btn-gold">
              Shop collection
            </Link>
            <Link to="/about" className="btn-outline">
              Our story
            </Link>
          </div>
        </div>

        <div className="mt-12 overflow-hidden rounded border border-line">
          <img
            src={heroImage}
            alt="The Zorevia fragrance collection: Élan, Intense, Vantage, Legacy, Noir and Oud"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      <ProductSection
        title="Featured perfumes"
        subtitle="Handpicked for you"
        products={featured}
        loading={loading}
        viewAllTo="/shop?featured=true"
      />

      <ProductSection
        title="New arrivals"
        subtitle="Just landed"
        products={newest}
        loading={loading}
        viewAllTo="/shop?sort=newest"
      />

      <ProductSection
        title="Best sellers"
        subtitle="Loved by our customers"
        products={bestSellers}
        loading={loading}
        viewAllTo="/shop"
      />

      {/* Shop by family */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-muted">Find your character</p>
          <h2 className="mt-1 text-3xl text-gold sm:text-4xl">Shop by fragrance family</h2>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {FAMILIES.map((family) => (
            <Link
              key={family}
              to={`/shop?family=${family}`}
              className="rounded border border-line bg-card px-4 py-6 text-center font-serif text-xl text-neutral-200 transition hover:border-gold hover:text-gold"
            >
              {capitalize(family)}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
};

export default Home;