import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import TabBar from "./components/TabBar";
import Footer from "./components/Footer";
import AgreementGate from "./components/AgreementGate";
import OfflineNotice from "./components/OfflineNotice";
import PageSkeleton from "./components/PageSkeleton";
import Seo from "./components/Seo";
import Bottle from "./components/shop/Bottle";
import { Button } from "./components/ui";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "./components/ProtectedRoute";
import SiteVisitRemindersPopup from "./components/SiteVisitRemindersPopup";
import LocationConsentGate from "./components/LocationConsentGate";
import AddressPromptPopup from "./components/AddressPromptPopup";
import CookieConsentPopup from "./components/CookieConsentPopup";
import InstallPromptPopup from "./components/InstallPromptPopup";

// Each page is its own download, so heavy extras (PDF receipts on orders, the
// map in admin) only reach people who open those pages.
//
// When a new version of the site goes live, a tab that was already open still
// asks for the old page files, which are gone. Reload once to pick up the new
// version instead of showing an error.
const RELOAD_KEY = "lumine_reloaded_at";
function page(load) {
  return lazy(() =>
    load().catch((err) => {
      let last = 0;
      try {
        last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      } catch {
        last = Date.now(); // can't remember, so don't risk reloading forever
      }
      if (navigator.onLine !== false && Date.now() - last > 30000) {
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    })
  );
}

const Home = page(() => import("./pages/Home"));
const About = page(() => import("./pages/About"));
const Catalog = page(() => import("./pages/Catalog"));
const Contact = page(() => import("./pages/Contact"));
const Login = page(() => import("./pages/Login"));
const Register = page(() => import("./pages/Register"));
const ForgotPassword = page(() => import("./pages/ForgotPassword"));
const VerifyResetCode = page(() => import("./pages/VerifyResetCode"));
const ResetPassword = page(() => import("./pages/ResetPassword"));
const Cart = page(() => import("./pages/Cart"));
const Checkout = page(() => import("./pages/Checkout"));
const OrderDetail = page(() => import("./pages/OrderDetail"));
const CustomerDashboard = page(() => import("./pages/CustomerDashboard"));
const DistributorDashboard = page(() => import("./pages/DistributorDashboard"));
const AdminDashboard = page(() => import("./pages/AdminDashboard"));
const Profile = page(() => import("./pages/Profile"));

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:bg-white focus:px-4 focus:py-3 focus:rounded-ctl focus:font-bold">
        Skip to the page
      </a>
      <ScrollToTop />
      <Navbar />
      <AgreementGate />
      <OfflineNotice />
      <SiteVisitRemindersPopup />
      <LocationConsentGate />
      <AddressPromptPopup />
      <CookieConsentPopup />
      <InstallPromptPopup />
      <main id="main" className="flex-1">
        <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-reset-code" element={<VerifyResetCode />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/become-a-distributor" element={<Navigate to="/register?role=distributor" replace />} />

          {/* Open to everyone: people can fill a cart first and sign in when
              they're ready to order. */}
          <Route path="/cart" element={<Cart />} />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute allowedRoles={["customer", "distributor", "admin"]}>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute allowedRoles={["customer", "distributor", "admin"]}>
                <OrderDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute allowedRoles={["customer"]}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={["customer", "distributor", "admin"]}>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/distributor"
            element={
              <ProtectedRoute allowedRoles={["distributor"]}>
                <DistributorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <TabBar />
    </div>
  );
}

function NotFound() {
  return (
    <div className="max-w-page mx-auto px-6 py-16 sm:py-24 flex flex-col items-center text-center">
      <Seo title="Page not found" path="/" />
      <Bottle name="plain" size="50cl" alt="" className="h-56 w-auto" />
      <h1 className="text-3xl sm:text-4xl mt-6">That page isn't on the shelf</h1>
      <p className="mt-2 text-navy-900/80 max-w-sm">The link may be old or typed wrongly. Everything we sell is in the shop.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button to="/catalog">Go to the shop</Button>
        <Button to="/" variant="outline">Home page</Button>
      </div>
    </div>
  );
}
