import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as wishlistService from "../services/wishlistService";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setProducts([]);
      return;
    }
    setLoading(true);
    wishlistService
      .getWishlist()
      .then((data) => setProducts(data.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  const ids = useMemo(() => new Set(products.map((p) => p._id)), [products]);

  const isWished = useCallback((productId) => ids.has(productId), [ids]);

  // Adds the product if it is not in the wishlist, removes it if it is.
  // Returns true when the product was added. Throws on error.
  const toggleWishlist = useCallback(
    async (productId) => {
      if (ids.has(productId)) {
        const data = await wishlistService.removeFromWishlist(productId);
        setProducts(data.products);
        return false;
      }
      const data = await wishlistService.addToWishlist(productId);
      setProducts(data.products);
      return true;
    },
    [ids]
  );

  const value = useMemo(
    () => ({ products, loading, isWished, toggleWishlist }),
    [products, loading, isWished, toggleWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider");
  return context;
};