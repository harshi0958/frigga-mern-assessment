import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext.jsx";

export default function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <main className="centered-state">Restoring your session...</main>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
