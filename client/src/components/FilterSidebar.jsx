import { useEffect, useState } from "react";
import { capitalize, formatPrice } from "../utils/format";

const toList = (value) => (value ? value.split(",").filter(Boolean) : []);

const Group = ({ title, children }) => (
  <div className="border-b border-line py-5">
    <h3 className="mb-3 text-xs uppercase tracking-widest text-muted">{title}</h3>
    {children}
  </div>
);

const Check = ({ checked, onChange, label }) => (
  <label className="flex cursor-pointer items-center gap-3 py-1 text-sm text-neutral-300 hover:text-gold">
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="h-4 w-4 accent-[#c9a24b]"
    />
    {label}
  </label>
);

const FilterSidebar = ({ options, params, onChange, onClear, hasFilters }) => {
  const [minPrice, setMinPrice] = useState(params.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(params.maxPrice || "");

  // Keep the price boxes in sync when filters are cleared
  useEffect(() => {
    setMinPrice(params.minPrice || "");
    setMaxPrice(params.maxPrice || "");
  }, [params.minPrice, params.maxPrice]);

  const toggle = (key, value) => {
    const list = toList(params[key]);
    const item = String(value);
    const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
    onChange({ [key]: next.join(",") });
  };

  const applyPrice = (e) => {
    e.preventDefault();
    onChange({ minPrice: minPrice.trim(), maxPrice: maxPrice.trim() });
  };

  return (
    <aside>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl text-gold">Filters</h2>
        {hasFilters && (
          <button type="button" onClick={onClear} className="text-xs text-muted hover:text-gold">
            Clear all
          </button>
        )}
      </div>

      {options?.families?.length > 0 && (
        <Group title="Fragrance family">
          {options.families.map((family) => (
            <Check
              key={family}
              label={capitalize(family)}
              checked={toList(params.family).includes(family)}
              onChange={() => toggle("family", family)}
            />
          ))}
        </Group>
      )}

      {options?.brands?.length > 1 && (
        <Group title="Brand">
          {options.brands.map((brand) => (
            <Check
              key={brand}
              label={brand}
              checked={toList(params.brand).includes(brand)}
              onChange={() => toggle("brand", brand)}
            />
          ))}
        </Group>
      )}

      {options?.sizes?.length > 0 && (
        <Group title="Size">
          {options.sizes.map((size) => (
            <Check
              key={size}
              label={`${size} ml`}
              checked={toList(params.size).includes(String(size))}
              onChange={() => toggle("size", size)}
            />
          ))}
        </Group>
      )}

      <Group title="Price range">
        <form onSubmit={applyPrice} className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder={options ? String(options.price.min) : "Min"}
              className="input px-3 py-2"
              aria-label="Minimum price"
            />
            <span className="text-muted">-</span>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={options ? String(options.price.max) : "Max"}
              className="input px-3 py-2"
              aria-label="Maximum price"
            />
          </div>
          {options && (
            <p className="text-xs text-muted">
              {formatPrice(options.price.min)} to {formatPrice(options.price.max)}
            </p>
          )}
          <button type="submit" className="btn-outline w-full px-4 py-2 text-xs">
            Apply
          </button>
        </form>
      </Group>

      <Group title="Availability">
        <Check
          label="In stock only"
          checked={params.inStock === "true"}
          onChange={() => onChange({ inStock: params.inStock === "true" ? "" : "true" })}
        />
      </Group>
    </aside>
  );
};

export default FilterSidebar;