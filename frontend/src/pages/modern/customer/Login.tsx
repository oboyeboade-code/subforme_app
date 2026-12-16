import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import AuthShell from "@/components/modern/AuthShell";
import { Input, Button } from "@/components/modern/UI";
import { useToast } from "@/hooks/use-toast";
import { handleLogin } from "@/lib/auth/loginHandler";
import { useQueryClient } from "@tanstack/react-query";
import { useUIVersion } from "@/components/uiversion/use-ui-version";
import { errorMessage } from "@/lib/utils";

const Login = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const { setVersion } = useUIVersion();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail ||!trimmedPassword) {
      toast.error({
        title: "Missing details",
        description: "Enter both your email and password to continue.",
      });
      return;
    }

    try {
      setLoading(true);
      await handleLogin({
        email: trimmedEmail,
        password: trimmedPassword,
        expectedRole: "customer",
        setLoading,
        navigate,
        queryClient,
        successMessage: "Welcome back",
        setVersion,
        useModern: true,
      });
    } catch (err: unknown) {
      // handleLogin should handle its own errors, but just in case
      toast.error({
        title: "Sign in failed",
        description: errorMessage(err, "Check your credentials and try again"),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Customer · Sign in"
      title="Welcome back to Subforme."
      lede="Sign in to view bundles, resend codes, and check what's still unused. Your inbox is the source of truth — this is just for housekeeping."
      accent="red"
      aside={
        <div>
          <p className="text- uppercase tracking-wider opacity-70">New here?</p>
          <p className="mt-2 text-sm">
            Open an account in under a minute.{" "}
            <Link to="/register" className="font-semibold underline underline-offset-4">
              Register →
            </Link>
          </p>
        </div>
      }
    >
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm font-medium text-print-red">Section A · Customer</p>
      </div>
      <h2 className="font-modern-display text-3xl">Sign in</h2>
      <p className="mt-2 text-ink/60 text-sm">Use your email and password.</p>

      <form onSubmit={onSubmit} className="mt-7 space-y-4">
        <Input
          name="email"
          type="email"
          label="Email address"
          placeholder="you@inbox.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoFocus
          required
        />
        <div className="relative">
          <Input
            name="password"
            type={show? "text" : "password"}
            label="Password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) =>!s)}
            className="absolute right-3 top-9 text-ink/50 hover:text-ink transition-colors"
            aria-label={show? "Hide password" : "Show password"}
            tabIndex={-1}
          >
            {show? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <Link
          to="/forgot-password"
          className="block text-right text-xs text-ink/55 hover:text-print-red transition-colors"
        >
          Forgot password?
        </Link>

        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={loading}
          aria-busy={loading}
        >
          {loading? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              Sign in <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        <div className="flex items-center gap-3 pt-1">
          <span className="h-px flex-1 bg-ink/10" />
          <span className="text- uppercase tracking-wider text-ink/45">or</span>
          <span className="h-px flex-1 bg-ink/10" />
        </div>

        <p className="text-center text-sm text-ink/65">
          Vendor?{" "}
          <Link to="/vendor-login" className="font-semibold text-ink underline underline-offset-4">
            Vendor sign-in →
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export default Login;