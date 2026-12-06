import React, { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { Center, Spinner } from "@chakra-ui/react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import CompareBar from "./components/CompareBar";
import AssistantWidget from "./components/AssistantWidget";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import CategoryPage from "./pages/CategoryPage";

const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Account = lazy(() => import("./pages/Account"));
const Admin = lazy(() => import("./pages/Admin"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders").then((m) => ({ default: m.default })));
const OrderSuccess = lazy(() => import("./pages/Orders").then((m) => ({ default: m.OrderSuccess })));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Compare = lazy(() => import("./pages/Compare"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main style={{ minHeight: "60vh" }}>
        <Suspense fallback={<Center py={20}><Spinner size="xl" color="brand.500" /></Center>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<CategoryPage key="all" title="All products" />} />
            <Route path="/mobile" element={<CategoryPage key="m" title="Mobiles" category="Mobile" />} />
            <Route path="/televisions" element={<CategoryPage key="t" title="Televisions" category="TV" />} />
            <Route path="/laptops" element={<CategoryPage key="l" title="Laptops" category="Laptop" />} />
            <Route path="/audio" element={<CategoryPage key="a" title="Audio" category="Audio" />} />
            <Route path="/homeappliances" element={<CategoryPage key="h" title="Home appliances" category="HomeAppliances" />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/signup" element={<AuthPage signup />} />
            <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
            <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
            <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/order-success/:id" element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <CompareBar />
      <AssistantWidget />
    </>
  );
}
