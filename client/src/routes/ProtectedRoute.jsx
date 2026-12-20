// src/routes/ProtectedRoute.jsx
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";

/**
 * Route guard backed by Zustand auth state with optional role enforcement.
 */
const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { user, isLoggedIn } = useAuthStore();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to={user?.role === "doctor" ? "/doctor/dashboard" : "/patient/dashboard"} replace />;
  }

  return children;
};

export default ProtectedRoute;
