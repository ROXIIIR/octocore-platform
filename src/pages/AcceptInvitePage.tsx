import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import octoLogo from "@/assets/octo_rate.png";

export default function AcceptInvitePage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    // Listen for the auth state change when the user clicks the invite link
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setIsReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error(t("auth.passwordMismatch", "Passwords do not match"));
      return;
    }
    if (password.length < 6) {
      toast.error(t("auth.passwordTooShort", "Password must be at least 6 characters"));
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(t("auth.accountActivated", "Account activated successfully!"));
      navigate("/hotel/dashboard", { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 landing-bg relative">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-6">
            <img src={octoLogo} alt="OctoCore" className="h-10 w-10 rounded-xl object-contain" />
            <span className="text-xl font-bold font-display text-white">OctoCore</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white">
            {t("auth.activateAccount", "Activate Your Account")}
          </h1>
          <p className="text-sm text-[hsl(var(--landing-muted))] mt-1">
            {t("auth.setPasswordSubtitle", "Set your password to get started")}
          </p>
        </div>
        <div className="rounded-2xl border border-[hsl(var(--landing-card-border))] bg-[hsl(var(--landing-card))] p-8 shadow-premium-lg">
          {!isReady ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4" />
              <p className="text-[hsl(var(--landing-muted))]">
                {t("auth.verifyingLink", "Verifying your invitation link...")}
              </p>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/80">
                  {t("auth.newPassword", "New Password")}
                </Label>
                <Input
                  id="password" type="password" placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                  required minLength={6}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-white/80">
                  {t("auth.confirmPassword", "Confirm Password")}
                </Label>
                <Input
                  id="confirmPassword" type="password" placeholder="••••••••"
                  value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                  required minLength={6}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                />
              </div>
              <Button type="submit" className="w-full bg-gradient-cta hover:opacity-90 h-11 text-white" disabled={isLoading}>
                {isLoading ? t("auth.activating", "Activating...") : t("auth.activateAccount", "Activate Account")}
              </Button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
