import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="mt-16 border-t border-line bg-surface">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
      <div>
        <p className="font-serif text-2xl tracking-[0.3em] text-gold">ZOREVIA</p>
        <p className="mt-1 text-xs uppercase tracking-[0.25em] text-muted">
          The essence of elegance
        </p>
        <p className="mt-4 max-w-xs text-sm text-muted">
          Premium men&rsquo;s fragrances, crafted to leave a lasting impression.
        </p>
      </div>
      <div>
        <h3 className="text-lg text-gold">Explore</h3>
        <ul className="mt-3 space-y-2 text-sm text-neutral-300">
          <li><Link to="/shop" className="hover:text-gold">Shop</Link></li>
          <li><Link to="/about" className="hover:text-gold">About us</Link></li>
          <li><Link to="/contact" className="hover:text-gold">Contact</Link></li>
          <li><Link to="/orders" className="hover:text-gold">My orders</Link></li>
        </ul>
      </div>
      <div>
        <h3 className="text-lg text-gold">Contact</h3>
        <ul className="mt-3 space-y-2 text-sm text-neutral-300">
          <li>support@zorevia.com</li>
          <li>Islamabad, Pakistan</li>
        </ul>
      </div>
    </div>
    <div className="border-t border-line py-4 text-center text-xs text-muted">
      &copy; {new Date().getFullYear()} Zorevia Perfume. All rights reserved.
    </div>
  </footer>
);

export default Footer;
