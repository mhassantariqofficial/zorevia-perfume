import { useState } from "react";
import toast from "react-hot-toast";
import usePageTitle from "../hooks/usePageTitle";

const Contact = () => {
  usePageTitle("Contact us", "Get in touch with the Zorevia team.");
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success("Thank you! We will get back to you soon.");
    setForm({ name: "", email: "", message: "" });
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <h1 className="text-center text-5xl text-gold">Contact us</h1>
      <p className="mt-3 text-center text-muted">
        Questions about an order or a fragrance? We would love to help.
      </p>
      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <div className="space-y-4 text-neutral-300">
          <div>
            <p className="label">Email</p>
            <p>support@zorevia.com</p>
          </div>
          <div>
            <p className="label">Location</p>
            <p>Islamabad, Pakistan</p>
          </div>
          <div>
            <p className="label">Hours</p>
            <p>Monday to Saturday, 10am to 7pm</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="label">Name</label>
            <input id="name" name="name" required value={form.name} onChange={handleChange} className="input" />
          </div>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" required value={form.email} onChange={handleChange} className="input" />
          </div>
          <div>
            <label htmlFor="message" className="label">Message</label>
            <textarea id="message" name="message" rows={5} required value={form.message} onChange={handleChange} className="input" />
          </div>
          <button type="submit" className="btn-gold w-full">Send message</button>
        </form>
      </div>
    </section>
  );
};

export default Contact;
