import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import CrashScreen from "./components/CrashScreen";
import ErrorBoundary from "./components/ErrorBoundary";
import { ToastProvider } from "./components/ui/Toast";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { PrivacyProvider } from "./context/PrivacyContext";
import { startReporting } from "./utils/reportError";
import "./index.css";

startReporting();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary fallback={<CrashScreen />}>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <PrivacyProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </PrivacyProvider>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
