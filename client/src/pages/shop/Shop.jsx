import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import ProductCard from "../../components/ProductCard";
import ProductGridSkeleton from "../../components/ProductGridSkeleton";
import Pagination from "../../components/Pagination";
import FilterSidebar from "../../components/FilterSidebar";
import { fetchFilterOptions, fetchProducts } from "../../services/productService";
import { getErrorMessage } from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

const LIMIT = 9;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const Shop = () => {
  usePageTitle("Shop", "Browse Zorevia men's perfumes. Filter by fragrance family, size and price.");

  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [options, setOptions] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const urlSearch = searchParams.get("search") || "";
  const [searchText, setSearchText] = useState(urlSearch);

  const params = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  const page = Math.max(parseInt(params.page) || 1, 1);
  const hasFilters = Object.keys(params).some((key) => key !== "page" && key !== "sort");

  // Changes some URL params. A new filter always goes back to page 1.
  const updateParams = useCallback(
    (updates, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(updates).forEach(([key, value]) => {
          if (value === undefined || value === null || value === "" || value === false) {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        });
        if (resetPage) next.delete("page");
        return next;
      });
    },
    [setSearchParams]
  );

  // Filter sidebar values (brands, families, sizes, price range)
  useEffect(() => {
    fetchFilterOptions()
      .then(setOptions)
      .catch(() => {});
  }, []);

  // Load products whenever the URL params change
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    fetchProducts({ ...params, limit: LIMIT })
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setMeta({ page: data.page, pages: data.pages, total: data.total });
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
  }, [params]);

  // Search box: wait 400ms after typing stops, then update the URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText.trim() !== urlSearch) updateParams({ search: searchText.trim() });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // If the URL search changes from outside (like "Clear all"), update the box
  useEffect(() => {
    setSearchText(urlSearch);
  }, [urlSearch]);

  const handlePageChange = (newPage) => {
    updateParams({ page: newPage }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => setSearchParams({});

  const sidebar = (
    <FilterSidebar
      options={options}
      params={params}
      onChange={updateParams}
      onClear={clearAll}
      hasFilters={hasFilters}
    />
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-muted">The collection</p>
        <h1 className="mt-1 text-4xl text-gold sm:text-5xl">Shop</h1>
      </div>

      {/* Search, sort and filter button */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by name or brand"
            className="input pl-11"
            aria-label="Search products"
          />
        </div>

        <select
          value={params.sort || "newest"}
          onChange={(e) => updateParams({ sort: e.target.value })}
          className="input sm:w-56"
          aria-label="Sort products"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="btn-outline lg:hidden"
        >
          <SlidersHorizontal size={16} /> Filters
        </button>
      </div>

      <div className="mt-8 flex gap-10">
        {/* Desktop sidebar */}
        <div className="hidden w-64 shrink-0 lg:block">{sidebar}</div>

        {/* Products */}
        <div className="min-w-0 flex-1">
          {!loading && !error && (
            <p className="mb-5 text-sm text-muted">
              {meta.total} {meta.total === 1 ? "perfume" : "perfumes"} found
            </p>
          )}

          {loading ? (
            <ProductGridSkeleton count={6} className="grid-cols-2 xl:grid-cols-3" />
          ) : error ? (
            <div className="rounded border border-line bg-card p-10 text-center">
              <p className="text-red-400">{error}</p>
              <button type="button" onClick={() => window.location.reload()} className="btn-outline mt-5">
                Try again
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded border border-line bg-card p-10 text-center">
              <h2 className="text-2xl text-gold">No perfumes found</h2>
              <p className="mt-2 text-muted">Try changing or clearing your filters.</p>
              {hasFilters && (
                <button type="button" onClick={clearAll} className="btn-gold mt-6">
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination page={meta.page} pages={meta.pages} onChange={handlePageChange} />
            </>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setFiltersOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-80 max-w-full overflow-y-auto bg-ink p-6">
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="mb-2 ml-auto flex text-muted hover:text-gold"
              aria-label="Close filters"
            >
              <X size={22} />
            </button>
            {sidebar}
            <button type="button" onClick={() => setFiltersOpen(false)} className="btn-gold mt-6 w-full">
              Show {meta.total} results
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default Shop;