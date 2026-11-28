import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import Loader from "../../components/Loader";
import * as productService from "../../services/productService";
import { getErrorMessage } from "../../services/api";
import { capitalize, formatPrice, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const Products = () => {
  usePageTitle("Admin products");

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    productService
      .fetchAdminProducts()
      .then((data) => setProducts(data.products))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(term) || p.brand.toLowerCase().includes(term)
    );
  }, [products, search]);

  // Quick switch for "featured" and "active"
  const toggle = async (product, field) => {
    const formData = new FormData();
    formData.append(field, String(!product[field]));

    setBusyId(product._id);
    try {
      const data = await productService.updateProduct(product._id, formData);
      setProducts((list) => list.map((p) => (p._id === product._id ? data.product : p)));
      toast.success("Product updated");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product) => {
    if (
      !window.confirm(
        `Delete "${product.name}"? Its images and reviews will also be deleted. Old orders keep their details.`
      )
    ) {
      return;
    }

    setBusyId(product._id);
    try {
      await productService.deleteProduct(product._id);
      setProducts((list) => list.filter((p) => p._id !== product._id));
      toast.success("Product deleted");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl text-gold">Products</h1>
        <Link to="/admin/products/new" className="btn-gold">
          <Plus size={16} /> Add product
        </Link>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search products"
        className="input mt-6 max-w-sm"
        aria-label="Search products"
      />

      {loading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-muted">No products found.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded border border-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-widest text-muted">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock</th>
                <th className="p-3 text-center">Featured</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-card">
              {filtered.map((product) => {
                const prices = product.variants.map((v) => v.price);
                const min = Math.min(...prices);
                const max = Math.max(...prices);
                const busy = busyId === product._id;
                return (
                  <tr key={product._id} className={busy ? "opacity-50" : ""}>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-[#efeae0]">
                          <img
                            src={optimizeImage(product.images[0]?.url, 100)}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-contain p-1"
                          />
                        </div>
                        <div>
                          <p className="text-neutral-100">{product.name}</p>
                          <p className="text-xs text-muted">{capitalize(product.family)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-gold">
                      {min === max ? formatPrice(min) : `${formatPrice(min)} - ${formatPrice(max)}`}
                    </td>
                    <td className="p-3">
                      <span
                        className={
                          product.stockStatus === "In stock"
                            ? "text-emerald-400"
                            : product.stockStatus === "Low stock"
                              ? "text-amber-400"
                              : "text-red-400"
                        }
                      >
                        {product.totalStock}
                      </span>
                      <span className="block text-xs text-muted">{product.stockStatus}</span>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggle(product, "isFeatured")}
                        disabled={busy}
                        aria-label={product.isFeatured ? "Remove from featured" : "Mark as featured"}
                      >
                        <Star
                          size={20}
                          className={product.isFeatured ? "fill-gold text-gold" : "text-neutral-600"}
                        />
                      </button>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggle(product, "isActive")}
                        disabled={busy}
                        className={`rounded border px-2 py-1 text-[11px] uppercase tracking-wider ${
                          product.isActive
                            ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                            : "border-neutral-500/30 bg-neutral-500/15 text-neutral-400"
                        }`}
                      >
                        {product.isActive ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-3">
                        <Link
                          to={`/admin/products/${product._id}/edit`}
                          className="text-gold hover:text-gold-light"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil size={18} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          disabled={busy}
                          className="text-muted hover:text-red-400"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Products;