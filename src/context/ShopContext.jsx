import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { useToast } from "@chakra-ui/react";
import useLocalStorage from "../hooks/useLocalStorage";
import { useAuth } from "./AuthContext";
import { cloudEnabled, loadUserData, saveUserData } from "../services/userData";

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

const MAX_QTY = 5;
const slim = (p) => ({
  id: p.id,
  name: p.name,
  brand: p.brand,
  category: p.category,
  price: p.price,
  mrp: p.mrp,
  save: p.save,
  img: p.img,
});

const OWNER_KEY = "rd_data_owner"; // who the locally cached cart/wishlist belongs to: a uid or "guest"
const LOCAL_KEYS = ["rd_cart", "rd_wishlist", "rd_compare", "rd_recent"];

const mergeCart = (a, b) => {
  const map = new Map(a.map((i) => [i.id, i]));
  b.forEach((i) => {
    const f = map.get(i.id);
    map.set(i.id, f ? { ...f, qty: Math.min(MAX_QTY, f.qty + i.qty) } : i);
  });
  return [...map.values()];
};
const mergeList = (a, b) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))];

// Cart, wishlist, compare list and recently viewed - persisted locally.
// When signed in (Firebase mode) cart + wishlist are also synced to Firestore:
//  - login:  guest items are merged into the account's saved data
//  - changes: saved to the cloud (debounced)
//  - logout: all personal data is wiped from state and localStorage
export function ShopProvider({ children }) {
  const toast = useToast();
  const { user } = useAuth();
  const [cart, setCart] = useLocalStorage("rd_cart", []); // [{...product, qty}]
  const [wishlist, setWishlist] = useLocalStorage("rd_wishlist", []);
  const [compare, setCompare] = useLocalStorage("rd_compare", []); // ids
  const [recent, setRecent] = useLocalStorage("rd_recent", []);

  const readyUid = useRef(null); // uid whose cloud data has finished loading

  // Login / logout / session restore.
  useEffect(() => {
    if (!cloudEnabled || user === undefined) return; // not configured, or auth still resolving
    const owner = localStorage.getItem(OWNER_KEY);

    if (user === null) {
      readyUid.current = null;
      if (owner && owner !== "guest") {
        // Previous user signed out: remove everything personal.
        setCart([]); setWishlist([]); setCompare([]); setRecent([]);
        LOCAL_KEYS.forEach((k) => localStorage.removeItem(k));
      }
      localStorage.setItem(OWNER_KEY, "guest");
      return;
    }

    let cancelled = false;
    loadUserData(user.uid)
      .then((remote) => {
        if (cancelled) return;
        const rCart = remote?.cart || [];
        const rWish = remote?.wishlist || [];
        if (owner === user.uid && remote) {
          // Same user restoring a session: the cloud copy wins (keeps devices in sync).
          setCart(rCart); setWishlist(rWish);
        } else if (owner === "guest" || !owner) {
          // Fresh login: keep what the guest added and merge it into the account.
          setCart((c) => mergeCart(rCart, c));
          setWishlist((w) => mergeList(rWish, w));
        } else if (owner !== user.uid) {
          // Local data belonged to someone else: never leak it into this account.
          setCart(rCart); setWishlist(rWish);
          setCompare([]); setRecent([]);
        }
        localStorage.setItem(OWNER_KEY, user.uid);
        readyUid.current = user.uid;
      })
      .catch((e) => {
        console.warn("Could not load saved data:", e.message);
        toast({ title: "Couldn't load your saved cart", description: "Check your connection and refresh.", status: "warning" });
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, user === null, user === undefined]);

  // Save cart + wishlist to the account after every change.
  useEffect(() => {
    if (!cloudEnabled || !user || readyUid.current !== user.uid) return;
    const t = setTimeout(() => {
      saveUserData(user.uid, { cart, wishlist }).catch((e) => console.warn("Save failed:", e.message));
    }, 500);
    return () => clearTimeout(t);
  }, [cart, wishlist, user]);

  const addToCart = useCallback(
    (product, qty = 1, { silent } = {}) => {
      setCart((c) => {
        const found = c.find((i) => i.id === product.id);
        if (found)
          return c.map((i) =>
            i.id === product.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i
          );
        return [...c, { ...slim(product), qty: Math.min(MAX_QTY, qty) }];
      });
      if (!silent)
        toast({ title: "Added to cart", status: "success", duration: 2000, position: "bottom" });
    },
    [setCart, toast]
  );
  const setQty = (id, qty) =>
    setCart((c) =>
      c.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i))
    );
  const removeFromCart = (id) => setCart((c) => c.filter((i) => i.id !== id));
  const clearCart = () => setCart([]);

  const toggleWishlist = (product) => {
    setWishlist((w) =>
      w.some((p) => p.id === product.id) ? w.filter((p) => p.id !== product.id) : [...w, slim(product)]
    );
  };
  const inWishlist = (id) => wishlist.some((p) => p.id === id);

  const toggleCompare = (id) => {
    if (!compare.includes(id) && compare.length >= 4) {
      toast({ title: "You can compare up to 4 products", status: "info", duration: 2500 });
      return;
    }
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  };

  const trackView = useCallback(
    (product) =>
      setRecent((r) => [slim(product), ...r.filter((p) => p.id !== product.id)].slice(0, 8)),
    [setRecent]
  );

  const totals = useMemo(() => {
    const count = cart.reduce((s, i) => s + i.qty, 0);
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const mrpTotal = cart.reduce((s, i) => s + (i.mrp || i.price) * i.qty, 0);
    const savings = Math.max(0, mrpTotal - subtotal);
    const delivery = subtotal === 0 || subtotal >= 5000 ? 0 : 99;
    return { count, subtotal, mrpTotal, savings, delivery, total: subtotal + delivery };
  }, [cart]);

  const value = {
    cart, addToCart, setQty, removeFromCart, clearCart, totals,
    wishlist, toggleWishlist, inWishlist,
    compare, toggleCompare, clearCompare: () => setCompare([]),
    recent, trackView,
  };
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
