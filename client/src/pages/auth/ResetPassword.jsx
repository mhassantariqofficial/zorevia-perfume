import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AuthLayout from "../../components/AuthLayout";
import { useAuth } from "../../context/AuthContext";
import * as authService from "../../services/authService";
import { getErrorMessage } from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

const ResetPassword = () => {
  usePageTitle("Reset password");
  const { token } = useParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error("Password must be at least 6 characters");
    if (form.password !== form.confirm) return toast.error("Passwords do not match");

    setSubmitting(true);
    try {
      const data = await authService.resetPassword(token, form.password);
      setSession(data);
      toast.success("Password updated");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Choose a new password"
      footer={
        <Link to="/forgot-password" className="text-gold hover:underline">
          Need a new link?
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="label">New password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm password</label>
          <input
            id="confirm"
            name="confirm"
            type="password"
            required
            autoComplete="new-password"
            value={form.confirm}
            onChange={handleChange}
            className="input"
          />
        </div>
        <button type="submit" disabled={submitting} className="btn-gold w-full">
          {submitting ? "Updating..." : "Update password"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
