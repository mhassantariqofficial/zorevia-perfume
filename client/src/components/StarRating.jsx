import { Star } from "lucide-react";

const StarRating = ({ value = 0, count, size = 14 }) => (
  <div className="flex items-center gap-1">
    <div className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= Math.round(value) ? "fill-gold text-gold" : "text-neutral-600"}
        />
      ))}
    </div>
    {count !== undefined && (
      <span className="text-xs text-muted">
        {count > 0 ? `${value.toFixed(1)} (${count})` : "No reviews yet"}
      </span>
    )}
  </div>
);

export default StarRating;