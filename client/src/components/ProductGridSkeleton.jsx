const ProductGridSkeleton = ({ count = 4, className = "" }) => (
  <div className={`grid gap-6 ${className}`}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="animate-pulse overflow-hidden rounded border border-line bg-card">
        <div className="aspect-square bg-surface" />
        <div className="space-y-3 p-4">
          <div className="h-3 w-1/3 rounded bg-surface" />
          <div className="h-5 w-3/4 rounded bg-surface" />
          <div className="h-3 w-1/2 rounded bg-surface" />
        </div>
      </div>
    ))}
  </div>
);

export default ProductGridSkeleton;