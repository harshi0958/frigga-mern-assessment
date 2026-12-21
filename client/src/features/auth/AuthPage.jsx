import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "./AuthContext.jsx";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, isLoading, login, register } = useAuth();
  const navigate = useNavigate();
  const [requestError, setRequestError] = useState("");
  const {
    register: registerField,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  if (isLoading) return <main className="centered-state">Restoring your session...</main>;
  if (user) return <Navigate to="/dashboard" replace />;

  async function onSubmit(values) {
    setRequestError("");
    try {
      await (isRegister ? register(values) : login(values));
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setRequestError(error.message);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="brand auth-brand" to="/dashboard">
          <span className="brand-mark">F</span>
          <span>Frigga Cloud</span>
        </Link>
        <p className="eyebrow">RESOURCE OPERATIONS</p>
        <h1 id="auth-title">{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-subtitle">
          {isRegister
            ? "Set up your workspace to manage cloud resources and incidents."
            : "Sign in to manage your cloud resources and incidents."}
        </p>
        <form className="form-stack" onSubmit={handleSubmit(onSubmit)} noValidate>
          {isRegister && (
            <label>
              Full name
              <input autoComplete="name" {...registerField("name")} />
              {errors.name && <span className="field-error">{errors.name.message}</span>}
            </label>
          )}
          <label>
            Email
            <input autoComplete="email" type="email" {...registerField("email")} />
            {errors.email && <span className="field-error">{errors.email.message}</span>}
          </label>
          <label>
            Password
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              type="password"
              {...registerField("password")}
            />
            {errors.password && <span className="field-error">{errors.password.message}</span>}
          </label>
          {requestError && <p className="request-error" role="alert">{requestError}</p>}
          <button className="button button-primary button-wide" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to Frigga Cloud?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
