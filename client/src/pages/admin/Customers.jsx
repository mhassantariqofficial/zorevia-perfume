import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";
import { fetchCustomers } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice } from "../../utils/format";
import usePageTitle from "../../hooks/usePageTitle";

const Customers = () => {
  usePageTitle("Admin customers");

  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const page = Math.max(parseInt(searchParams.get("page")) || 1, 1);

  const [searchText, setSearchText] = useState(search);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    fetchCustomers({ search: search || undefined, page, limit: 15 })
      .then((result) => {
        if (!cancelled) setData(result);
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
  }, [search, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchParams(searchText.trim() ? { search: searchText.trim() } : {});
  };

  const changePage = (newPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(newPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div>
      <h1 className="text-4xl text-gold">Customers</h1>

      <form onSubmit={handleSearch} className="relative mt-6 max-w-sm">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search by name or email (press Enter)"
          className="input pl-11"
          aria-label="Search customers"
        />
      </form>

      {loading ? (
        <Loader />
      ) : error ? (
        <p className="mt-8 text-red-400">{error}</p>
      ) : data.customers.length === 0 ? (
        <p className="mt-8 text-muted">No customers found.</p>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted">{data.total} customers</p>
          <div className="mt-3 overflow-x-auto rounded border border-line">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-surface text-xs uppercase tracking-widest text-muted">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Joined</th>
                  <th className="p-3 text-right">Orders</th>
                  <th className="p-3 text-right">Total spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-card">
                {data.customers.map((customer) => (
                  <tr key={customer._id}>
                    <td className="p-3 text-neutral-100">{customer.name}</td>
                    <td className="p-3 text-muted">{customer.email}</td>
                    <td className="p-3 text-muted">{customer.phone || "-"}</td>
                    <td className="p-3 text-muted">{formatDate(customer.createdAt)}</td>
                    <td className="p-3 text-right">{customer.orderCount}</td>
                    <td className="p-3 text-right text-gold">{formatPrice(customer.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={data.page} pages={data.pages} onChange={changePage} />
        </>
      )}
    </div>
  );
};

export default Customers;