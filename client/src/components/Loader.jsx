const Loader = ({ className = "min-h-[50vh]" }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-gold" />
  </div>
);

export default Loader;
