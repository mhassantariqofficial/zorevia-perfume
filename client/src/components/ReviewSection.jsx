import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { Star, Trash2 } from "lucide-react";
import StarRating from "./StarRating";
import Pagination from "./Pagination";
import { useAuth } from "../context/AuthContext";
import * as reviewService from "../services/reviewService";
import { getErrorMessage } from "../services/api";
import { formatDate } from "../utils/format";

const ReviewSection = ({ slug, onChanged }) => {
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(
    async (pageToLoad) => {
      try {
        const result = await reviewService.fetchReviews(slug, { page: pageToLoad, limit: 5 });
        setData(result);
      } catch {
        // keep the old data if loading fails
      } finally {
        setLoading(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    setLoading(true);
    load(page);
  }, [load, page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1) return toast.error("Please select a star rating");

    setSubmitting(true);
    try {
      await reviewService.createReview(slug, { rating, comment });
      toast.success("Thank you for your review");
      setRating(0);
      setComment("");
      setPage(1);
      await load(1);
      onChanged?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await reviewService.deleteReview(id);
      toast.success("Review deleted");
      await load(page);
      onChanged?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const total = data?.ratingCount || 0;

  return (
    <section className="mt-16 border-t border-line pt-12">
      <h2 className="text-3xl text-gold">Customer reviews</h2>

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        {/* Summary */}
        <div>
          <p className="font-serif text-6xl text-neutral-100">
            {total > 0 ? data.ratingAvg.toFixed(1) : "-"}
          </p>
          <div className="mt-2">
            <StarRating value={data?.ratingAvg || 0} size={18} />
          </div>
          <p className="mt-2 text-sm text-muted">
            {total === 0 ? "No reviews yet" : `${total} ${total === 1 ? "review" : "reviews"}`}
          </p>

          <div className="mt-5 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = data?.breakdown?.[star] || 0;
              const percent = total ? (count / total) * 100 : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs text-muted">
                  <span className="w-3">{star}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded bg-surface">
                    <div className="h-full bg-gold" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="w-6 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* List and form */}
        <div className="lg:col-span-2">
          {/* Write a review */}
          <div className="rounded border border-line bg-card p-5">
            <h3 className="text-xl text-neutral-100">Write a review</h3>

            {!user ? (
              <p className="mt-3 text-sm text-muted">
                <Link to="/login" state={{ from: location }} className="text-gold hover:underline">
                  Login
                </Link>{" "}
                to review this perfume. Only customers who received the product can review it.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="mt-3 space-y-4">
                <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHover(n)}
                      aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    >
                      <Star
                        size={26}
                        className={
                          n <= (hover || rating) ? "fill-gold text-gold" : "text-neutral-600"
                        }
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="Share your experience (optional)"
                  className="input"
                />
                <button type="submit" disabled={submitting} className="btn-gold">
                  {submitting ? "Submitting..." : "Submit review"}
                </button>
              </form>
            )}
          </div>

          {/* Reviews */}
          <div className="mt-6 space-y-4">
            {loading && !data ? (
              <p className="text-sm text-muted">Loading reviews...</p>
            ) : data?.reviews?.length === 0 ? (
              <p className="text-sm text-muted">Be the first to review this perfume.</p>
            ) : (
              data?.reviews?.map((review) => {
                const canDelete = isAdmin || review.user?._id === user?._id;
                return (
                  <article key={review._id} className="rounded border border-line bg-card p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-neutral-100">{review.user?.name || "Customer"}</p>
                        <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StarRating value={review.rating} />
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(review._id)}
                            className="text-muted hover:text-red-400"
                            aria-label="Delete review"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="mt-3 whitespace-pre-line text-sm text-neutral-300">
                        {review.comment}
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </div>

          <Pagination page={data?.page || 1} pages={data?.pages || 1} onChange={setPage} />
        </div>
      </div>
    </section>
  );
};

export default ReviewSection;