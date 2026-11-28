import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Banknote, Check, CreditCard, Plus } from "lucide-react";
import Loader from "../../components/Loader";
import AddressForm from "../../components/AddressForm";
import PriceSummary from "../../components/PriceSummary";
import { useCart } from "../../context/CartContext";
import * as addressService from "../../services/addressService";
import * as couponService from "../../services/couponService";
import * as orderService from "../../services/orderService";
import { getErrorMessage } from "../../services/api";
import { formatPrice, optimizeImage, sortAddresses } from "../../utils/format";
import { estimateDelivery } from "../../utils/pricing";
import usePageTitle from "../../hooks/usePageTitle";

const STEPS = ["Address", "Payment", "Review"];

const AddressLines = ({ address }) => (
  <>
    <p className="text-neutral-100">
      {address.fullName} <span className="text-muted">&middot; {address.phone}</span>
    </p>
    <p className="text-sm text-muted">
      {address.street}, {address.city}
      {address.state ? `, ${address.state}` : ""} {address.postalCode}
    </p>
  </>
);

const Checkout = () => {
  usePageTitle("Checkout");

  const navigate = useNavigate();
  const { cart, loading: cartLoading, refreshCart } = useCart();

  const [step, setStep] = useState(0);

  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("COD");

  const [couponInput, setCouponInput] = useState("");
  const [applied, setApplied] = useState(null);
  const [applying, setApplying] = useState(false);

  const [placing, setPlacing] = useState(false);

  // Load saved addresses
  useEffect(() => {
    addressService
      .getAddresses()
      .then((data) => {
        const list = sortAddresses(data.addresses);
        setAddresses(list);
        setSelectedId((list.find((a) => a.isDefault) || list[0])?._id || null);
        setShowForm(list.length === 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setAddressesLoading(false));
  }, []);

  const handleAddAddress = async (values) => {
    setSavingAddress(true);
    try {
      const before = new Set(addresses.map((a) => a._id));
      const data = await addressService.addAddress(values);
      const list = sortAddresses(data.addresses);
      const added = list.find((a) => !before.has(a._id));

      setAddresses(list);
      setSelectedId(added?._id || list[0]?._id || null);
      setShowForm(false);
      toast.success("Address saved");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    setApplying(true);
    try {
      const data = await couponService.applyCoupon(couponInput.trim());
      setApplied({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
        deliveryCharge: data.deliveryCharge,
      });
      setCouponInput("");
      toast.success("Coupon applied");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setApplying(false);
    }
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const payload = { paymentMethod, addressId: selectedId };
      if (applied) payload.couponCode = applied.code;

      const data = await orderService.createOrder(payload);

      // Card payment: go to the secure Stripe page
      if (data.checkoutUrl) {
        refreshCart();
        window.location.href = data.checkoutUrl;
        return;
      }

      toast.success("Order placed");
      navigate(`/order-success/${data.order._id}`, { replace: true });
      refreshCart(); // the server already emptied the cart
    } catch (error) {
      toast.error(getErrorMessage(error));
      setPlacing(false);
    }
  };

  if (cartLoading || addressesLoading) return <Loader className="min-h-[60vh]" />;

  if (cart.items.length === 0 && !placing) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-4xl text-gold">Your cart is empty</h1>
        <p className="mt-3 text-muted">Add a perfume to your cart before checkout.</p>
        <Link to="/shop" className="btn-gold mt-8">
          Browse the collection
        </Link>
      </section>
    );
  }

  const selectedAddress = addresses.find((a) => a._id === selectedId);
  const discount = applied?.discountAmount || 0;
  const delivery = applied ? applied.deliveryCharge : estimateDelivery(cart.subtotal);
  const total = cart.subtotal - discount + delivery;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl text-gold sm:text-5xl">Checkout</h1>

      {/* Step indicator */}
      <ol className="mt-6 flex items-center gap-3 text-sm">
        {STEPS.map((label, index) => (
          <li key={label} className="flex items-center gap-3">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs ${
                index < step
                  ? "border-gold bg-gold text-ink"
                  : index === step
                    ? "border-gold text-gold"
                    : "border-line text-muted"
              }`}
            >
              {index < step ? <Check size={14} /> : index + 1}
            </span>
            <span className={index === step ? "text-gold" : "text-muted"}>{label}</span>
            {index < STEPS.length - 1 && <span className="h-px w-6 bg-line sm:w-12" />}
          </li>
        ))}
      </ol>

      {cart.hasIssues && (
        <div className="mt-6 rounded border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-300">
          Some items in your cart have a problem.{" "}
          <Link to="/cart" className="underline">
            Go back to your cart
          </Link>{" "}
          to fix them.
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* Step 1: address */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-2xl text-neutral-100">Delivery address</h2>

              {addresses.map((address) => (
                <label
                  key={address._id}
                  className={`flex cursor-pointer gap-4 rounded border p-4 ${
                    selectedId === address._id ? "border-gold bg-gold/5" : "border-line bg-card"
                  }`}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={selectedId === address._id}
                    onChange={() => setSelectedId(address._id)}
                    className="mt-1 accent-[#c9a24b]"
                  />
                  <div>
                    <AddressLines address={address} />
                    {address.isDefault && (
                      <span className="mt-1 inline-block text-[11px] uppercase tracking-widest text-gold">
                        Default
                      </span>
                    )}
                  </div>
                </label>
              ))}

              {showForm ? (
                <AddressForm
                  initial={{ isDefault: addresses.length === 0 }}
                  submitLabel="Save and use this address"
                  submitting={savingAddress}
                  onSubmit={handleAddAddress}
                  onCancel={addresses.length > 0 ? () => setShowForm(false) : undefined}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="flex items-center gap-2 text-sm text-gold hover:underline"
                >
                  <Plus size={16} /> Add a new address
                </button>
              )}

              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={!selectedId}
                className="btn-gold mt-2"
              >
                Continue to payment
              </button>
            </div>
          )}

          {/* Step 2: payment */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-2xl text-neutral-100">Payment method</h2>

              {[
                {
                  value: "COD",
                  title: "Cash on Delivery",
                  text: "Pay in cash when your order arrives.",
                  icon: Banknote,
                },
                {
                  value: "Stripe",
                  title: "Card payment",
                  text: "Pay securely by card on Stripe's page (test mode: use card 4242 4242 4242 4242).",
                  icon: CreditCard,
                },
              ].map(({ value, title, text, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer gap-4 rounded border p-4 ${
                    paymentMethod === value ? "border-gold bg-gold/5" : "border-line bg-card"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === value}
                    onChange={() => setPaymentMethod(value)}
                    className="mt-1 accent-[#c9a24b]"
                  />
                  <Icon size={22} className="mt-0.5 shrink-0 text-gold" />
                  <div>
                    <p className="text-neutral-100">{title}</p>
                    <p className="text-sm text-muted">{text}</p>
                  </div>
                </label>
              ))}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setStep(0)} className="btn-outline">
                  Back
                </button>
                <button type="button" onClick={() => setStep(2)} className="btn-gold">
                  Review order
                </button>
              </div>
            </div>
          )}

          {/* Step 3: review */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl text-neutral-100">Review your order</h2>

              <div className="rounded border border-line bg-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="label">Delivering to</p>
                    {selectedAddress && <AddressLines address={selectedAddress} />}
                  </div>
                  <button type="button" onClick={() => setStep(0)} className="text-sm text-gold hover:underline">
                    Change
                  </button>
                </div>
                <div className="mt-4 flex items-start justify-between gap-4 border-t border-line pt-4">
                  <div>
                    <p className="label">Payment</p>
                    <p className="text-neutral-100">
                      {paymentMethod === "COD" ? "Cash on Delivery" : "Card payment (Stripe)"}
                    </p>
                  </div>
                  <button type="button" onClick={() => setStep(1)} className="text-sm text-gold hover:underline">
                    Change
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {cart.items.map((item) => (
                  <div key={item._id} className="flex items-center gap-4 rounded border border-line bg-card p-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-[#efeae0]">
                      <img
                        src={optimizeImage(item.product.image, 160)}
                        alt={item.product.name}
                        loading="lazy"
                        className="h-full w-full object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-neutral-100">{item.product.name}</p>
                      <p className="text-sm text-muted">
                        {item.size} ml &times; {item.quantity}
                      </p>
                    </div>
                    <p className="text-gold">{formatPrice(item.lineTotal)}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(1)} className="btn-outline">
                  Back
                </button>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={placing || cart.hasIssues}
                  className="btn-gold"
                >
                  {placing
                    ? "Placing order..."
                    : paymentMethod === "Stripe"
                      ? "Place order and pay"
                      : "Place order"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary with coupon */}
        <div>
          <PriceSummary
            itemsTotal={cart.subtotal}
            discountAmount={discount}
            couponCode={applied?.code}
            deliveryCharge={delivery}
            total={total}
          >
            <div className="mt-5 border-t border-line pt-5">
              {applied ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-emerald-400">Coupon {applied.code} applied</span>
                  <button type="button" onClick={() => setApplied(null)} className="text-muted hover:text-red-400">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    maxLength={30}
                    className="input px-3 py-2 uppercase"
                    aria-label="Coupon code"
                  />
                  <button type="submit" disabled={applying} className="btn-outline px-4 py-2 text-xs">
                    {applying ? "..." : "Apply"}
                  </button>
                </form>
              )}
              <p className="mt-3 text-xs text-muted">The final total is confirmed by our server.</p>
            </div>
          </PriceSummary>
        </div>
      </div>
    </section>
  );
};

export default Checkout;