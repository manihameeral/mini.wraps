
import DealDetailPage from "./pages/DealDetail";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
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
import NotesPage from "./pages/Notes";
import FAQPage from "./pages/FAQ";
import ContactPage from "./pages/Contact";
import ChangePasswordPage from "./pages/ChangePassword";
import AIPage from "./pages/AI";
import AIGuidePage from "./pages/AIGuide";
import PrivacyPage from "./pages/Privacy";
import WishlistPage from "./pages/Wishlist";
import OrdersPage from "./pages/Orders";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <ToastProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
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
