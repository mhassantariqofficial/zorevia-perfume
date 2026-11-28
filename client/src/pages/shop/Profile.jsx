import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus } from "lucide-react";
import Loader from "../../components/Loader";
import AddressForm from "../../components/AddressForm";
import { useAuth } from "../../context/AuthContext";
import * as addressService from "../../services/addressService";
import { getErrorMessage } from "../../services/api";
import { sortAddresses } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const Profile = () => {
  usePageTitle("My profile");

  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    addressService
      .getAddresses()
      .then((data) => setAddresses(sortAddresses(data.addresses)))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  // Runs an address API call and updates the list from the response
  const runAddressAction = async (action, successMessage) => {
    setSavingAddress(true);
    try {
      const data = await action();
      setAddresses(sortAddresses(data.addresses));
      setShowForm(false);
      setEditingId(null);
      toast.success(successMessage);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleAdd = (values) =>
    runAddressAction(() => addressService.addAddress(values), "Address saved");

  const handleUpdate = (id, values) =>
    runAddressAction(() => addressService.updateAddress(id, values), "Address updated");

  const handleSetDefault = (id) =>
    runAddressAction(() => addressService.setDefaultAddress(id), "Default address changed");

  const handleDelete = (id) => {
    if (!window.confirm("Delete this address?")) return;
    runAddressAction(() => addressService.deleteAddress(id), "Address deleted");
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl text-gold sm:text-5xl">My profile</h1>

      {/* Account details */}
      <form onSubmit={handleProfileSubmit} className="mt-8 rounded border border-line bg-card p-6">
        <h2 className="text-2xl text-neutral-100">Account details</h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="label">Name</label>
            <input
              id="name"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="phone" className="label">Phone</label>
            <input
              id="phone"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input"
              placeholder="03001234567"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="email" className="label">Email</label>
            <input id="email" value={user.email} disabled className="input opacity-60" />
          </div>
        </div>

        <button type="submit" disabled={savingProfile} className="btn-gold mt-5">
          {savingProfile ? "Saving..." : "Save changes"}
        </button>
      </form>

      {/* Addresses */}
      <div className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl text-neutral-100">Saved addresses</h2>
          {!showForm && !editingId && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 text-sm text-gold hover:underline"
            >
              <Plus size={16} /> Add address
            </button>
          )}
        </div>

        {loading ? (
          <Loader className="min-h-[20vh]" />
        ) : (
          <div className="mt-5 space-y-4">
            {showForm && (
              <AddressForm
                initial={{ isDefault: addresses.length === 0 }}
                submitting={savingAddress}
                onSubmit={handleAdd}
                onCancel={() => setShowForm(false)}
              />
            )}

            {addresses.length === 0 && !showForm && (
              <p className="rounded border border-line bg-card p-6 text-center text-muted">
                You have no saved addresses yet.
              </p>
            )}

            {addresses.map((address) =>
              editingId === address._id ? (
                <AddressForm
                  key={address._id}
                  initial={address}
                  submitLabel="Update address"
                  submitting={savingAddress}
                  onSubmit={(values) => handleUpdate(address._id, values)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <article key={address._id} className="rounded border border-line bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-neutral-100">
                        {address.fullName} <span className="text-muted">&middot; {address.phone}</span>
                      </p>
                      <p className="text-sm text-muted">
                        {address.street}, {address.city}
                        {address.state ? `, ${address.state}` : ""} {address.postalCode}
                      </p>
                      <p className="text-sm text-muted">{address.country}</p>
                    </div>
                    {address.isDefault && (
                      <span className="rounded border border-gold px-2 py-1 text-[11px] uppercase tracking-widest text-gold">
                        Default
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingId(address._id);
                      }}
                      className="text-gold hover:underline"
                    >
                      Edit
                    </button>
                    {!address.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(address._id)}
                        disabled={savingAddress}
                        className="text-neutral-300 hover:text-gold"
                      >
                        Set as default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(address._id)}
                      disabled={savingAddress}
                      className="text-muted hover:text-red-400"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default Profile;