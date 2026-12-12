
import DealDetailPage from "./pages/DealDetail";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { WishlistProvider } from "./context/WishlistContext";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import HomePage from "./pages/Home";
import ShopPage from "./pages/Shop";
import ProductDetailPage from "./pages/ProductDetail";
import CustomizePage from "./pages/Customize";
import CartPage from "./pages/Cart";
import CheckoutPage from "./pages/Checkout";
import ProfilePage from "./pages/Profile";
import PersonalDetailsPage from "./pages/PersonalDetails";
import NotesPage from "./pages/Notes";
import FAQPage from "./pages/FAQ";
import ContactPage from "./pages/Contact";
import ChangePasswordPage from "./pages/ChangePassword";
import AIPage from "./pages/AI";
import AIGuidePage from "./pages/AIGuide";
import PrivacyPage from "./pages/Privacy";
import WishlistPage from "./pages/Wishlist";
import OrdersPage from "./pages/Orders";
import AdminPage from "./pages/Admin";

const LAST_PAGE_KEY = "mini.wraps.lastPage";
const SKIP_BACK = [
  "/login",
  "/signup",
  "/checkout",
  "/profile",
  "/profile/details",
  "/notes",
  "/change-password",
  "/orders",
  "/cart",
  "/admin",
];

function RememberLastPage() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (SKIP_BACK.some((path) => pathname === path)) return;
    const idx = window.history.state?.idx;
    sessionStorage.setItem(
      LAST_PAGE_KEY,
      JSON.stringify({
        path: `${pathname}${search}${hash}`,
        idx: typeof idx === "number" ? idx : 0,
      }),
    );
  }, [pathname, search, hash]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <RememberLastPage />
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <ToastProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route element={<Layout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shop" element={<ShopPage />} />
                    <Route path="/deal/:id" element={<DealDetailPage />} />
                    <Route path="/product/:id" element={<ProductDetailPage />} />
                    <Route path="/customize" element={<CustomizePage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/faq" element={<FAQPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/ai" element={<AIPage />} />
                    <Route path="/ai-guide" element={<AIGuidePage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/wishlist" element={<WishlistPage />} />
                    <Route element={<ProtectedRoute />}>
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/profile/details" element={<PersonalDetailsPage />} />
                      <Route path="/notes" element={<NotesPage />} />
                      <Route path="/change-password" element={<ChangePasswordPage />} />
                      <Route path="/orders" element={<OrdersPage />} />
                    </Route>
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </ToastProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
