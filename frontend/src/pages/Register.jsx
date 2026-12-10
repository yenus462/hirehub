import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "../schemas/auth";
import { useAuth } from "../hooks/useAuth";
import { usePageTitle } from "../hooks/usePageTitle";
import { getErrorMessage, getFieldErrors } from "../utils/errors";
import { homeFor } from "../utils/roles";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";

const ROLE_OPTIONS = [
  { value: "SEEKER", title: "Job seeker", text: "I am looking for a job" },
  { value: "RECRUITER", title: "Recruiter", text: "I want to hire people" },
];

function Register() {
  usePageTitle("Create an account");

  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: "SEEKER", name: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      // The confirmation field is only for the browser, so it is not sent
      const user = await registerUser({ name: values.name, email: values.email, password: values.password, role: values.role });
      navigate(homeFor(user.role), { replace: true });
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
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Create your account</h1>
      <p className="mt-2 text-slate-600">It takes less than a minute.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-slate-700">I am a</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLE_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white p-3 text-sm shadow-sm transition has-checked:border-brand-600 has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-600"
              >
                <input type="radio" value={option.value} className="sr-only" {...register("role")} />
                <span className="block font-semibold text-slate-900">{option.title}</span>
                <span className="block text-slate-600">{option.text}</span>
              </label>
            ))}
          </div>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-sm text-red-600">
              {errors.role.message}
            </p>
          )}
        </fieldset>

        <Input label="Full name" autoComplete="name" placeholder="Your full name" error={errors.name && errors.name.message} {...register("name")} />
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
          autoComplete="new-password"
          placeholder="At least 8 characters"
          hint="Use 8 to 72 characters."
          error={errors.password && errors.password.message}
          {...register("password")}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirmPassword && errors.confirmPassword.message}
          {...register("confirmPassword")}
        />

        <Alert tone="error">{serverError}</Alert>

        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export default Register;