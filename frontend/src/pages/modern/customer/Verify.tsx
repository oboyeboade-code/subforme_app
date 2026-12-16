import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, ShieldCheck } from "lucide-react";
import { Card, Input, Button, Pill } from "@/components/modern/UI";
import { cn } from "@/lib/utils";
import { codeApi } from "@/lib/api/code.api";

type VerificationResult = {
  ok: boolean;
  msg: string;
};

const Verify = () => {
  const [auth, setAuth] = useState("");
  const [serv, setServ] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const verify = async () => {
    if (!auth.trim() || !serv.trim()) {
      setResult({ ok: false, msg: "Please fill both fields" });
      return;
    }

    setChecking(true);
    setResult(null);
    try {
      const response = await codeApi.validate(auth, serv);
      const data = response.data;
      if (data.valid) {
        setResult({
          ok: true,
          msg: data.serviceName ? `${data.serviceName} · ready to use` : "Valid · ready to use",
        });
      } else {
        setResult({ ok: false, msg: `Code is ${data.status.replace("_", " ")}` });
      }
    } catch (error) {
      setResult({
        ok: false,
        msg: error instanceof Error ? error.message : "Unable to validate code",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-5 md:px-8 py-10 md:py-14">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="p-7 md:p-10">
          <div className="flex items-center gap-3 mb-3">
            <span className="h-10 w-10 rounded-2xl bg-gradient-to-br from-print-red to-print-orange text-paper flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <Pill tone="red">Validity check</Pill>
          </div>
          <h1 className="font-modern-display text-3xl md:text-4xl tracking-tight mb-3">
            Verify service code
          </h1>
          <p className="text-sm text-muted-foreground mb-7">
            Check a code assigned to your account before visiting the provider. This does not redeem
            the code.
          </p>

          <div className="space-y-4">
            <Input
              name="auth"
              label="Auth code"
              placeholder="AUTH-XXXXXXXX"
              value={auth}
              onChange={(e) => setAuth(e.target.value.toUpperCase())}
              disabled={checking}
            />
            <Input
              name="serv"
              label="Service code"
              placeholder="SERV-XXXXXXXX"
              value={serv}
              onChange={(e) => setServ(e.target.value.toUpperCase())}
              disabled={checking}
            />

            <Button onClick={verify} size="lg" fullWidth disabled={checking}>
              {checking ? "Checking…" : "Verify"}
            </Button>

            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 22 }}
                  className={cn(
                    "rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2.5",
                    result.ok
                      ? "bg-print-green/10 text-print-green border border-print-green/25"
                      : "bg-print-red/10 text-print-red border border-print-red/25",
                  )}
                >
                  {result.ok ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <X className="h-4 w-4" strokeWidth={3} />
                  )}
                  {result.msg}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

export default Verify;
