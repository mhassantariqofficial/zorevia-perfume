import { useState } from "react";

const FIELDS = ["fullName", "phone", "street", "city", "state", "postalCode", "country"];

const buildInitial = (initial = {}) => {
  const form = {
    fullName: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "Pakistan",
    isDefault: false,
  };
  FIELDS.forEach((key) => {
    if (initial[key] !== undefined && initial[key] !== null) form[key] = initial[key];
  });
  form.isDefault = Boolean(initial.isDefault);
  return form;
};

const AddressForm = ({
  initial,
  submitLabel = "Save address",
  submitting = false,
  onSubmit,
  onCancel,
}) => {
  const [form, setForm] = useState(() => buildInitial(initial));

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {};
    FIELDS.forEach((key) => {
      payload[key] = String(form[key]).trim();
    });
    payload.country = payload.country || "Pakistan";
    payload.isDefault = form.isDefault;
    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded border border-line bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="label">Full name</label>
          <input id="fullName" name="fullName" required minLength={2} maxLength={80} value={form.fullName} onChange={handleChange} className="input" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone</label>
          <input id="phone" name="phone" required minLength={7} maxLength={20} value={form.phone} onChange={handleChange} className="input" placeholder="03001234567" />
        </div>
      </div>

      <div>
        <label htmlFor="street" className="label">Street address</label>
        <input id="street" name="street" required minLength={3} maxLength={200} value={form.street} onChange={handleChange} className="input" placeholder="House, street, area" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className="label">City</label>
          <input id="city" name="city" required minLength={2} maxLength={60} value={form.city} onChange={handleChange} className="input" />
        </div>
        <div>
          <label htmlFor="state" className="label">State / Province</label>
          <input id="state" name="state" maxLength={60} value={form.state} onChange={handleChange} className="input" />
        </div>
        <div>
          <label htmlFor="postalCode" className="label">Postal code</label>
          <input id="postalCode" name="postalCode" maxLength={20} value={form.postalCode} onChange={handleChange} className="input" />
        </div>
        <div>
          <label htmlFor="country" className="label">Country</label>
          <input id="country" name="country" maxLength={60} value={form.country} onChange={handleChange} className="input" />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-3 text-sm text-neutral-300">
        <input
          type="checkbox"
          name="isDefault"
          checked={form.isDefault}
          onChange={handleChange}
          className="h-4 w-4 accent-[#c9a24b]"
        />
        Make this my default address
      </label>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={submitting} className="btn-gold">
          {submitting ? "Saving..." : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-outline">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default AddressForm;