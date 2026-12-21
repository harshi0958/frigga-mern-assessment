import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import AuthPage from "./features/auth/AuthPage.jsx";
import { AuthProvider } from "./features/auth/AuthContext.jsx";
import ProtectedRoute from "./app/ProtectedRoute.jsx";
import DashboardPage from "./features/dashboard/DashboardPage.jsx";
import IncidentPage from "./features/incidents/IncidentPage.jsx";
import ResourcePage from "./features/resources/ResourcePage.jsx";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route
                  path="/dashboard"
                  element={<DashboardPage />}
                />
                <Route path="/resources" element={<ResourcePage />} />
                <Route path="/incidents" element={<IncidentPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
