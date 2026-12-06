import React from "react";
import { act, renderHook } from "@testing-library/react";
import { ChakraProvider } from "@chakra-ui/react";
import { ShopProvider, useShop } from "./ShopContext";

jest.mock("./AuthContext", () => ({ useAuth: () => ({ user: null }) }));
jest.mock("../services/userData", () => ({ cloudEnabled: false, loadUserData: jest.fn(), saveUserData: jest.fn() }));

const wrapper = ({ children }) => (
  <ChakraProvider><ShopProvider>{children}</ShopProvider></ChakraProvider>
);
const phone = { id: "1", name: "Phone", brand: "Acme", category: "Mobile", price: 3000, mrp: 4000 };
const tv = { id: "2", name: "TV", brand: "Acme", category: "TV", price: 20000, mrp: 25000 };

beforeEach(() => localStorage.clear());

test("adding the same product twice increases quantity", () => {
  const { result } = renderHook(() => useShop(), { wrapper });
  act(() => { result.current.addToCart(phone, 1, { silent: true }); });
  act(() => { result.current.addToCart(phone, 1, { silent: true }); });
  expect(result.current.cart).toHaveLength(1);
  expect(result.current.cart[0].qty).toBe(2);
});

test("quantity is capped at 5", () => {
  const { result } = renderHook(() => useShop(), { wrapper });
  act(() => { result.current.addToCart(phone, 9, { silent: true }); });
  expect(result.current.cart[0].qty).toBe(5);
  act(() => { result.current.setQty("1", 99); });
  expect(result.current.cart[0].qty).toBe(5);
});

test("delivery is charged below ₹5,000 and free above", () => {
  const { result } = renderHook(() => useShop(), { wrapper });
  act(() => { result.current.addToCart(phone, 1, { silent: true }); });
  expect(result.current.totals).toMatchObject({ subtotal: 3000, delivery: 99, total: 3099, savings: 1000 });
  act(() => { result.current.addToCart(tv, 1, { silent: true }); });
  expect(result.current.totals).toMatchObject({ subtotal: 23000, delivery: 0, total: 23000 });
});

test("wishlist toggles and compare is limited to 4", () => {
  const { result } = renderHook(() => useShop(), { wrapper });
  act(() => { result.current.toggleWishlist(phone); });
  expect(result.current.inWishlist("1")).toBe(true);
  act(() => { result.current.toggleWishlist(phone); });
  expect(result.current.inWishlist("1")).toBe(false);
  ["a", "b", "c", "d", "e"].forEach((id) => act(() => { result.current.toggleCompare(id); }));
  expect(result.current.compare).toEqual(["a", "b", "c", "d"]);
});
