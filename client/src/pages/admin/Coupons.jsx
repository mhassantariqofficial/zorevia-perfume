import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Loader from "../../components/Loader";
import * as couponService from "../../services/couponService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const emptyForm = {
  code: "",
  discountType: "percentage",
  value: "",
  minOrderAmount: "0",
  expiresAt: "",
  usageLimit: "",
  isActive: true,
};

const toForm = (coupon) => ({
  code: coupon.code,
  discountType: coupon.discountType,
  value: String(coupon.value),
  minOrderAmount: String(coupon.minOrderAmount),
  expiresAt: new Date(coupon.expiresAt).toLocaleDateString("en-CA"), // YYYY-MM-DD
  usageLimit: coupon.usageLimit === null ? "" : String(coupon.usageLimit),
  isActive: coupon.isActive,
});

const getState = (coupon) => {
  if (new Date(coupon.expiresAt) < new Date()) return "Expired";
  if (!coupon.isActive) return "Inactive";
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return "Used up";
  return "Active";
};

const STATE_STYLES = {
  Active: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
  Inactive: "border-neutral-500/30 bg-neutral-500/15 text-neutral-400",
  Expired: "border-red-400/30 bg-red-400/15 text-red-300",
  "Used up": "border-amber-400/30 bg-amber-400/15 text-amber-300",
};

const Coupons = () => {
  usePageTitle("Admin coupons");

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = hidden
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    couponService
      .fetchCoupons()
      .then((data) => setCoupons(data.coupons))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  const openEdit = (coupon) => {
    setEditingId(coupon._id);
    setForm(toForm(coupon));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setForm(null);
    setEditingId(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      code: form.code.trim(),
      discountType: form.discountType,
      value: Number(form.value),
      minOrderAmount: Number(form.minOrderAmount) || 0,
      // End of the chosen day, so the coupon works for the whole last day
      expiresAt: new Date(`${form.expiresAt}T23:59:59`).toISOString(),
      usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editingId) await couponService.updateCoupon(editingId, payload);
      else await couponService.createCoupon(payload);

      toast.success(editingId ? "Coupon updated" : "Coupon created");
      closeForm();
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (coupon) => {
    setBusyId(coupon._id);
    try {
      await couponService.updateCoupon(coupon._id, { isActive: !coupon.isActive });
      toast.success(coupon.isActive ? "Coupon deactivated" : "Coupon activated");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}? Old orders keep their discount.`)) return;

    setBusyId(coupon._id);
    try {
      await couponService.deleteCoupon(coupon._id);
      toast.success("Coupon deleted");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl text-gold">Coupons</h1>
        {!form && (
          <button type="button" onClick={openNew} className="btn-gold">
            <Plus size={16} /> New coupon
          </button>
        )}
      </div>

      {form && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded border border-line bg-card p-5">
          <h2 className="text-xl text-neutral-100">{editingId ? "Edit coupon" : "New coupon"}</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="code" className="label">Code</label>
              <input id="code" name="code" required minLength={3} maxLength={30} value={form.code} onChange={handleChange} className="input uppercase" placeholder="WELCOME10" />
            </div>
            <div>
              <label htmlFor="discountType" className="label">Type</label>
              <select id="discountType" name="discountType" value={form.discountType} onChange={handleChange} className="input">
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat amount (Rs.)</option>
              </select>
            </div>
            <div>
              <label htmlFor="value" className="label">
                Value {form.discountType === "percentage" ? "(1 to 100)" : "(Rs.)"}
              </label>
              <input id="value" name="value" type="number" required min="1" max={form.discountType === "percentage" ? 100 : undefined} value={form.value} onChange={handleChange} className="input" />
            </div>
            <div>
              <label htmlFor="minOrderAmount" className="label">Minimum order (Rs.)</label>
              <input id="minOrderAmount" name="minOrderAmount" type="number" min="0" value={form.minOrderAmount} onChange={handleChange} className="input" />
            </div>
            <div>
              <label htmlFor="expiresAt" className="label">Expiry date</label>
              <input id="expiresAt" name="expiresAt" type="date" required value={form.expiresAt} onChange={handleChange} className="input" />
            </div>
            <div>
              <label htmlFor="usageLimit" className="label">Usage limit (empty = unlimited)</label>
              <input id="usageLimit" name="usageLimit" type="number" min="1" value={form.usageLimit} onChange={handleChange} className="input" placeholder="Unlimited" />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-neutral-300">
            <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="h-4 w-4 accent-[#c9a24b]" />
            Active
          </label>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-gold">
              {saving ? "Saving..." : editingId ? "Update coupon" : "Create coupon"}
            </button>
            <button type="button" onClick={closeForm} className="btn-outline">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader />
      ) : coupons.length === 0 ? (
        <p className="mt-8 text-muted">No coupons yet. Create your first one.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded border border-line">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-widest text-muted">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Discount</th>
                <th className="p-3">Min order</th>
                <th className="p-3">Expires</th>
                <th className="p-3">Used</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-card">
              {coupons.map((coupon) => {
                const state = getState(coupon);
                const busy = busyId === coupon._id;
                return (
                  <tr key={coupon._id} className={busy ? "opacity-50" : ""}>
                    <td className="p-3 font-semibold text-gold">{coupon.code}</td>
                    <td className="p-3">
                      {coupon.discountType === "percentage"
                        ? `${coupon.value}%`
                        : formatPrice(coupon.value)}
                    </td>
                    <td className="p-3 text-muted">
                      {coupon.minOrderAmount > 0 ? formatPrice(coupon.minOrderAmount) : "None"}
                    </td>
                    <td className="p-3 text-muted">{formatDate(coupon.expiresAt)}</td>
                    <td className="p-3">
                      {coupon.usedCount} / {coupon.usageLimit === null ? "\u221E" : coupon.usageLimit}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block rounded border px-2 py-1 text-[11px] uppercase tracking-wider ${STATE_STYLES[state]}`}
                      >
                        {state}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-4">
                        <button
                          type="button"
                          onClick={() => toggleActive(coupon)}
                          disabled={busy}
                          className="text-xs text-neutral-300 hover:text-gold"
                        >
                          {coupon.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(coupon)}
                          className="text-gold hover:text-gold-light"
                          aria-label={`Edit ${coupon.code}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(coupon)}
                          disabled={busy}
                          className="text-muted hover:text-red-400"
                          aria-label={`Delete ${coupon.code}`}
                        >
                          <Trash2 size={16} />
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

export default Coupons;