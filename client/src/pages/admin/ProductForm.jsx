import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ImagePlus, X } from "lucide-react";
import Loader from "../../components/Loader";
import * as productService from "../../services/productService";
import { getErrorMessage } from "../../services/api";
import { capitalize, optimizeImage } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const FAMILIES = ["woody", "fresh", "oud", "spicy", "aquatic", "amber"];
const SIZES = [30, 50, 100];
const MAX_FILES = 6;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const emptyVariants = () =>
  SIZES.map((size) => ({ size, enabled: false, price: "", stock: "" }));

const initialForm = () => ({
  name: "",
  brand: "Zorevia",
  family: "woody",
  description: "",
  top: "",
  middle: "",
  base: "",
  isFeatured: false,
  isActive: true,
  variants: emptyVariants(),
});

const Section = ({ title, hint, children }) => (
  <div className="rounded border border-line bg-card p-5">
    <h2 className="text-xl text-neutral-100">{title}</h2>
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    <div className="mt-4">{children}</div>
  </div>
);

const ProductForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageTitle(isEdit ? "Edit product" : "Add product");

  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [existingImages, setExistingImages] = useState([]);
  const [removedIds, setRemovedIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]); // [{ file, preview }]
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const previewsRef = useRef([]);

  // Free the memory of image previews when leaving the page
  useEffect(
    () => () => previewsRef.current.forEach((url) => URL.revokeObjectURL(url)),
    []
  );

  // Load the product when editing
  useEffect(() => {
    if (!isEdit) return;

    productService
      .fetchAdminProduct(id)
      .then(({ product }) => {
        setForm({
          name: product.name,
          brand: product.brand,
          family: product.family,
          description: product.description,
          top: (product.notes?.top || []).join(", "),
          middle: (product.notes?.middle || []).join(", "),
          base: (product.notes?.base || []).join(", "),
          isFeatured: product.isFeatured,
          isActive: product.isActive,
          variants: SIZES.map((size) => {
            const found = product.variants.find((v) => v.size === size);
            return found
              ? { size, enabled: true, price: String(found.price), stock: String(found.stock) }
              : { size, enabled: false, price: "", stock: "" };
          }),
        });
        setExistingImages(product.images);
      })
      .catch((error) => {
        toast.error(getErrorMessage(error));
        navigate("/admin/products", { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleVariant = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    }));
  };

  const handleFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = ""; // lets the same file be picked again

    const valid = [];
    for (const file of picked) {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image`);
      } else if (file.size > MAX_SIZE) {
        toast.error(`${file.name} is bigger than 5 MB`);
      } else {
        valid.push(file);
      }
    }

    const room = MAX_FILES - newFiles.length;
    if (valid.length > room) toast.error(`You can add up to ${MAX_FILES} new images at a time`);

    const added = valid.slice(0, room).map((file) => {
      const preview = URL.createObjectURL(file);
      previewsRef.current.push(preview);
      return { file, preview };
    });
    setNewFiles((prev) => [...prev, ...added]);
  };

  const removeNewFile = (preview) => {
    URL.revokeObjectURL(preview);
    setNewFiles((prev) => prev.filter((f) => f.preview !== preview));
  };

  const toggleRemoveExisting = (publicId) => {
    setRemovedIds((prev) =>
      prev.includes(publicId) ? prev.filter((x) => x !== publicId) : [...prev, publicId]
    );
  };

  const imagesLeft = existingImages.length - removedIds.length + newFiles.length;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const variants = form.variants
      .filter((v) => v.enabled)
      .map((v) => ({ size: v.size, price: Number(v.price), stock: Number(v.stock) }));

    if (variants.length === 0) return toast.error("Enable at least one size");
    for (const v of variants) {
      if (!(v.price > 0)) return toast.error(`Enter a price for ${v.size}ml`);
      if (!Number.isInteger(v.stock) || v.stock < 0) {
        return toast.error(`Stock for ${v.size}ml must be a whole number, 0 or more`);
      }
    }
    if (imagesLeft < 1) return toast.error("A product needs at least one image");

    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("brand", form.brand.trim() || "Zorevia");
    formData.append("family", form.family);
    formData.append("description", form.description.trim());
    formData.append(
      "notes",
      JSON.stringify({ top: form.top, middle: form.middle, base: form.base })
    );
    formData.append("variants", JSON.stringify(variants));
    formData.append("isFeatured", String(form.isFeatured));
    formData.append("isActive", String(form.isActive));
    if (isEdit) formData.append("removeImages", JSON.stringify(removedIds));
    newFiles.forEach(({ file }) => formData.append("images", file));

    setSaving(true);
    try {
      if (isEdit) await productService.updateProduct(id, formData);
      else await productService.createProduct(formData);

      toast.success(isEdit ? "Product updated" : "Product created");
      navigate("/admin/products");
    } catch (error) {
      toast.error(getErrorMessage(error));
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl text-gold">{isEdit ? "Edit product" : "Add product"}</h1>
        <Link to="/admin/products" className="text-sm text-muted hover:text-gold">
          &larr; Back to products
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section title="Basic info">
            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="label">Name</label>
                <input id="name" name="name" required maxLength={80} value={form.name} onChange={handleChange} className="input" placeholder="Zorevia Noir" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="brand" className="label">Brand</label>
                  <input id="brand" name="brand" maxLength={60} value={form.brand} onChange={handleChange} className="input" />
                </div>
                <div>
                  <label htmlFor="family" className="label">Fragrance family</label>
                  <select id="family" name="family" value={form.family} onChange={handleChange} className="input">
                    {FAMILIES.map((family) => (
                      <option key={family} value={family}>{capitalize(family)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="description" className="label">Description</label>
                <textarea id="description" name="description" required rows={5} value={form.description} onChange={handleChange} className="input" />
              </div>
            </div>
          </Section>

          <Section title="Fragrance notes" hint="Separate notes with commas, for example: Lemon, Black Pepper">
            <div className="space-y-4">
              {[
                ["top", "Top notes"],
                ["middle", "Heart (middle) notes"],
                ["base", "Base notes"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={key} className="label">{label}</label>
                  <input id={key} name={key} value={form[key]} onChange={handleChange} className="input" />
                </div>
              ))}
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Sizes, prices and stock" hint="Tick every size you sell. Each size has its own price and stock.">
            <div className="space-y-3">
              {form.variants.map((variant, index) => (
                <div
                  key={variant.size}
                  className={`grid items-center gap-3 rounded border p-3 sm:grid-cols-[110px_1fr_1fr] ${
                    variant.enabled ? "border-gold/60" : "border-line"
                  }`}
                >
                  <label className="flex cursor-pointer items-center gap-2 text-neutral-100">
                    <input
                      type="checkbox"
                      checked={variant.enabled}
                      onChange={(e) => handleVariant(index, "enabled", e.target.checked)}
                      className="h-4 w-4 accent-[#c9a24b]"
                    />
                    {variant.size} ml
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    disabled={!variant.enabled}
                    value={variant.price}
                    onChange={(e) => handleVariant(index, "price", e.target.value)}
                    placeholder="Price (Rs.)"
                    className="input px-3 py-2 disabled:opacity-40"
                    aria-label={`Price for ${variant.size}ml`}
                  />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={!variant.enabled}
                    value={variant.stock}
                    onChange={(e) => handleVariant(index, "stock", e.target.value)}
                    placeholder="Stock"
                    className="input px-3 py-2 disabled:opacity-40"
                    aria-label={`Stock for ${variant.size}ml`}
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Images"
            hint={`PNG, JPG or WebP, up to 5 MB each. The first image is the main one. Currently ${imagesLeft} image(s).`}
          >
            <div className="flex flex-wrap gap-3">
              {existingImages.map((image) => {
                const removed = removedIds.includes(image.public_id);
                return (
                  <div
                    key={image.public_id}
                    className="relative h-24 w-24 overflow-hidden rounded border border-line bg-[#efeae0]"
                  >
                    <img
                      src={optimizeImage(image.url, 200)}
                      alt=""
                      className={`h-full w-full object-contain p-1 ${removed ? "opacity-30" : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => toggleRemoveExisting(image.public_id)}
                      className="absolute right-1 top-1 rounded-full bg-ink/80 p-1 text-white hover:text-red-400"
                      aria-label={removed ? "Keep this image" : "Remove this image"}
                    >
                      <X size={12} />
                    </button>
                    {removed && (
                      <span className="absolute inset-x-0 bottom-0 bg-red-500 text-center text-[10px] text-white">
                        Will be removed
                      </span>
                    )}
                  </div>
                );
              })}

              {newFiles.map(({ preview }) => (
                <div
                  key={preview}
                  className="relative h-24 w-24 overflow-hidden rounded border border-gold bg-[#efeae0]"
                >
                  <img src={preview} alt="" className="h-full w-full object-contain p-1" />
                  <button
                    type="button"
                    onClick={() => removeNewFile(preview)}
                    className="absolute right-1 top-1 rounded-full bg-ink/80 p-1 text-white hover:text-red-400"
                    aria-label="Remove this new image"
                  >
                    <X size={12} />
                  </button>
                  <span className="absolute inset-x-0 bottom-0 bg-gold text-center text-[10px] text-ink">
                    New
                  </span>
                </div>
              ))}

              {newFiles.length < MAX_FILES && (
                <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed border-line text-xs text-muted hover:border-gold hover:text-gold">
                  <ImagePlus size={22} />
                  Add
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFiles}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </Section>

          <Section title="Visibility">
            <div className="space-y-3 text-sm text-neutral-300">
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={handleChange} className="h-4 w-4 accent-[#c9a24b]" />
                Featured (shown on the home page)
              </label>
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="h-4 w-4 accent-[#c9a24b]" />
                Active (visible in the shop)
              </label>
            </div>
          </Section>
        </div>
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-gold">
          {saving ? "Saving..." : isEdit ? "Save changes" : "Create product"}
        </button>
        <Link to="/admin/products" className="btn-outline">
          Cancel
        </Link>
      </div>
    </form>
  );
};

export default ProductForm;