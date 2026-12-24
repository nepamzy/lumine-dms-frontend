import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PageSkeleton from "./PageSkeleton";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageSkeleton />;

  // Remember where they were heading (an order link from an email, say) so
  // signing in takes them there instead of to the shop.
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;

  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;

  return children;
}
