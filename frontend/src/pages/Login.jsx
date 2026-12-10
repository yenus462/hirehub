import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "../schemas/auth";
import { useAuth } from "../hooks/useAuth";
import { usePageTitle } from "../hooks/usePageTitle";
import { getErrorMessage, getFieldErrors } from "../utils/errors";
import { homeFor } from "../utils/roles";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";

function Login() {
  usePageTitle("Log in");

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState("");

  // If the person was sent here from a locked page, we return them there afterwards
  const from = location.state && location.state.from && location.state.from.pathname;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const user = await login(values.email, values.password);
      navigate(from || homeFor(user.role), { replace: true });
    } catch (error) {
      const fields = getFieldErrors(error);
      if (fields.length > 0) {
        fields.forEach((item) => setError(item.field, { message: item.message }));
      } else {
        setServerError(getErrorMessage(error));
      }
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Welcome back</h1>
      <p className="mt-2 text-slate-600">Log in to continue to HireHub.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email && errors.email.message}
          {...register("email")}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password && errors.password.message}
          {...register("password")}
        />

        <Alert tone="error">{serverError}</Alert>

        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to HireHub?{" "}
        <Link to="/register" className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>

      {import.meta.env.DEV && (
        <div className="mt-8 rounded-lg border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Development demo accounts</p>
          <p className="mt-1">Seeker: seeker@example.com / Seeker1234</p>
          <p>Recruiter: recruiter@example.com / Recruiter1234</p>
        </div>
      )}
    </div>
  );
}

export default Login;