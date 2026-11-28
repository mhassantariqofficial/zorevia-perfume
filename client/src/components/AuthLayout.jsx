const AuthLayout = ({ title, subtitle, children, footer }) => (
  <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
    <div className="w-full rounded border border-line bg-card p-8">
      <h1 className="text-center text-3xl text-gold">{title}</h1>
      {subtitle && <p className="mt-2 text-center text-sm text-muted">{subtitle}</p>}
      <div className="mt-6">{children}</div>
      {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
    </div>
  </section>
);

export default AuthLayout;
