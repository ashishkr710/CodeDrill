/**
 * RegisterPage — Accessible registration form with React Hook Form + Zod validation,
 * premium dark glassmorphism design, and real-time password strength indicator.
 */
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { Code2, Mail, Lock, User, Loader2, Sparkles } from "lucide-react";
import { authApiService } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/* ---------- Zod schema ---------- */
const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters")
      .max(40, "Display name cannot exceed 40 characters"),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .max(100, "Email cannot exceed 100 characters"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password cannot exceed 100 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

/* ---------- Password strength util ---------- */
function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score, label: "Weak", color: "bg-rose-500" };
  if (score <= 3) return { score, label: "Fair", color: "bg-amber-500" };
  return { score, label: "Strong", color: "bg-emerald-500" };
}

/* ---------- Component ---------- */
export function RegisterPage() {
  const navigate = useNavigate();
  const { setTokens, accessToken } = useAuthStore();

  useEffect(() => {
    if (accessToken) navigate("/", { replace: true });
  }, [accessToken, navigate]);

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const password = watch("password", "");
  const { score, label, color } = getPasswordStrength(password);

  const onSubmit = async (data: RegisterForm) => {
    try {
      const result = await authApiService.register({
        email: data.email,
        password: data.password,
        displayName: data.displayName,
      });
      setTokens(result.accessToken, result.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError("root", {
        message:
          err instanceof Error
            ? err.message
            : "Registration failed. Please try again.",
      });
    }
  };

  const fieldClass = (hasError: boolean) =>
    `pl-10 ${hasError ? "border-destructive focus-visible:ring-destructive" : ""}`;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-3 mb-8 group">
        <div className="h-10 w-10 rounded-xl border border-border bg-secondary flex items-center justify-center shadow-sm group-hover:bg-accent transition-colors">
          <Code2 className="h-5 w-5 text-foreground" />
        </div>
        <span className="font-bold text-xl tracking-tight text-foreground">
          CodeDrill
        </span>
      </Link>

      {/* Card */}
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
          {/* Header */}
          <div className="mb-6 text-center">
            <Badge className="mb-4 gap-2">
              <Sparkles className="h-3.5 w-3.5" />
              Free forever — no credit card needed
            </Badge>
            <h1 className="text-2xl font-bold text-white mb-1">
              Create your account
            </h1>
            <p className="text-slate-400 text-sm">
              Start mastering Java Collections & DSA today
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            {/* Root error */}
            {errors.root && (
              <Alert variant="destructive">
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}

            {/* Display Name */}
            <div className="space-y-1.5">
              <Label htmlFor="register-display-name">Display name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                <Input
                  id="register-display-name"
                  type="text"
                  autoComplete="name"
                  {...register("displayName")}
                  placeholder="Alex Coder"
                  className={fieldClass(!!errors.displayName)}
                />
              </div>
              {errors.displayName && (
                <p className="text-xs text-rose-400">
                  {errors.displayName.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="register-email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                <Input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  {...register("email")}
                  placeholder="you@example.com"
                  className={fieldClass(!!errors.email)}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-400">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="register-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                <Input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  {...register("password")}
                  placeholder="Min. 8 characters"
                  className={fieldClass(!!errors.password)}
                />
              </div>
              {/* Strength meter */}
              {password && (
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex gap-1 flex-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                          i <= score ? color : "bg-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      score <= 1
                        ? "text-rose-400"
                        : score <= 3
                          ? "text-amber-400"
                          : "text-emerald-400"
                    }`}
                  >
                    {label}
                  </span>
                </div>
              )}
              {errors.password && (
                <p className="text-xs text-rose-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="register-confirm-password">
                Confirm password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                <Input
                  id="register-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  {...register("confirmPassword")}
                  placeholder="Repeat your password"
                  className={fieldClass(!!errors.confirmPassword)}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-rose-400">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <Button
              id="register-submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Creating account…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Create Account
                </>
              )}
            </Button>

            <p className="text-center text-xs text-slate-500 pt-1">
              By registering you agree to our terms of service.
            </p>
          </form>

          {/* Footer */}
          <p className="mt-5 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
