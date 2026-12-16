import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import AuthShell from "@/components/modern/AuthShell";
import { Input, Button } from "@/components/modern/UI";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api/";

const ForgotPassword = () => {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      toast.error({ title: "Missing email", description: "Please enter your email address" });
      return;
    }

    if (cooldown) return;

    try {
      setLoading(true);
      await authApi.forgotPassword(trimmedEmail);
      setSent(true);
      setCooldown(true);
      // 60s cooldown to prevent spam
      setTimeout(() => setCooldown(false), 60000);
    } catch (err: unknown) {
      // Don't leak whether email exists — generic message
      toast.error({
        title: "Couldn't send reset link",
        description: "If the email is registered, you'll receive a link. Try again in a minute.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTryDifferent = () => {
    setSent(false);
    setEmail(""); // clear it so typo doesn't persist
  };

  return (
    <AuthShell
      eyebrow="Customer · Reset"
      title="Forgot your password?"
      lede="Drop your email below and we'll send you a one-time reset link. It expires in 30 minutes — no struggle."
      accent="red"
      aside={
        <div>
          <p className="text-[11px] uppercase tracking-wider opacity-80">Need an account?</p>
          <p className="mt-2 text-sm text-paper/90">
            <Link to="/register" className="underline underline-offset-4">
              Create one in under a minute →
            </Link>
          </p>
        </div>
      }
    >
      <h2 className="font-modern-display text-3xl">Reset password</h2>
      <p className="mt-2 text-ink/60 text-sm">We'll mail a link to your inbox.</p>

      {sent ? (
        <div className="mt-7 rounded-2xl border border-print-green/30 bg-print-green/5 p-5">
          <CheckCircle2 className="h-6 w-6 text-print-green mb-2" />
          <p className="font-modern-display text-lg">Check your inbox</p>
          <p className="mt-1 text-sm text-ink/70">
            If an account exists for that email, you'll receive a reset link shortly.
          </p>
          <Button
            variant="ghost"
            fullWidth
            className="mt-5"
            onClick={handleTryDifferent}
            disabled={cooldown}
          >
            <ArrowLeft className="h-4 w-4" />
            {cooldown ? "Wait 60s to resend" : "Try a different email"}
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <Input
            name="email"
            label="Email address"
            type="email"
            placeholder="you@inbox.com"
            icon={<Mail className="h-4 w-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
            required
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            disabled={loading || cooldown}
            aria-busy={loading}
          >
            {loading ? (
              "Sending…"
            ) : cooldown ? (
              "Wait 60s to resend"
            ) : (
              <>
                Send reset link <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
          <p className="pt-1 text-center text-sm text-ink/65">
            Remembered it?{" "}
            <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
              Back to sign in →
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
