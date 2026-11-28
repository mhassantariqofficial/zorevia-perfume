import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as cartService from "../services/cartService";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const emptyCart = { items: [], itemCount: 0, subtotal: 0, hasIssues: false };

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id;

  const [cart, setCart] = useState(emptyCart);
  const [loaded, setLoaded] = useState(false);

  const refreshCart = useCallback(async () => {
    try {
      const data = await cartService.getCart();
      setCart(data.cart);
    } catch {
      // the Navbar count just stays as it was
    }
  }, []);

  // Load the cart after login, clear it after logout
  useEffect(() => {
    setLoaded(false);
    if (!userId) {
      setCart(emptyCart);
      return;
    }
    refreshCart().finally(() => setLoaded(true));
  }, [userId, refreshCart]);

  const loading = Boolean(userId) && !loaded;

  // These throw on error, so the page can show the message from the API
  const addItem = useCallback(async ({ productId, size, quantity }) => {
    const data = await cartService.addToCart({ productId, size, quantity });
    setCart(data.cart);
  }, []);

  const updateItem = useCallback(async (itemId, quantity) => {
    const data = await cartService.updateCartItem(itemId, quantity);
    setCart(data.cart);
  }, []);

  const removeItem = useCallback(async (itemId) => {
    const data = await cartService.removeCartItem(itemId);
    setCart(data.cart);
  }, []);

  const clearCart = useCallback(async () => {
    const data = await cartService.clearCart();
    setCart(data.cart);
  }, []);

  const value = useMemo(
    () => ({ cart, loading, refreshCart, addItem, updateItem, removeItem, clearCart }),
    [cart, loading, refreshCart, addItem, updateItem, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
};