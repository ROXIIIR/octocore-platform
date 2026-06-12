import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import octoLogo from "@/assets/octo_rate.png";

const REMEMBERED_EMAIL_KEY = "octocore_remembered_email";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { user, role, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBERED_EMAIL_KEY);
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    if (user && role && !loading) {
      navigate(role === "admin" ? "/admin/dashboard" : "/hotel/dashboard", { replace: true });
    }
  }, [user, role, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    if (rememberMe) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }
    const { error } = await signIn(email, password);
    setIsLoading(false);
    if (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 landing-bg relative">
      <Link to="/" className="absolute top-6 left-6 flex items-center gap-1.5 text-sm text-[hsl(var(--landing-muted))] hover:text-white transition-colors">
        <ArrowLeft className="h-4 w-4" />
        {t("auth.backToHome")}
      </Link>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <img src={octoLogo} alt="OctoCore" className="h-10 w-10 rounded-xl object-contain" />
            <span className="text-xl font-bold font-display text-white">OctoCore</span>
          </Link>
          <h1 className="text-2xl font-bold font-display text-white">{t("auth.welcomeBack")}</h1>
          <p className="text-sm text-[hsl(var(--landing-muted))] mt-1">{t("auth.signInSubtitle")}</p>
        </div>
        <div className="rounded-2xl border border-[hsl(var(--landing-card-border))] bg-[hsl(var(--landing-card))] p-8 shadow-premium-lg">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white/80">{t("common.email")}</Label>
              <Input id="email" type="email" placeholder="you@hotel.com" value={email} onChange={e => setEmail(e.target.value)} required className="bg-white/5 border-white/10 text-white placeholder:text-white/30" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-white/80">{t("auth.password")}</Label>
                <span className="text-xs text-[hsl(var(--hotel-orange))] cursor-pointer hover:underline">{t("auth.forgotPassword")}</span>
              </div>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required className="bg-white/5 border-white/10 text-white placeholder:text-white/30" />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="remember"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked === true)}
                className="border-white/20 data-[state=checked]:bg-[hsl(var(--hotel-orange))] data-[state=checked]:border-[hsl(var(--hotel-orange))]"
              />
              <Label htmlFor="remember" className="text-sm text-white/60 cursor-pointer">{t("auth.rememberMe", "Remember me")}</Label>
            </div>
            <Button type="submit" className="w-full bg-gradient-cta hover:opacity-90 h-11 text-white" disabled={isLoading}>
              {isLoading ? t("auth.signingIn") : t("auth.signIn")}
            </Button>
          </form>
          <div className="mt-6 text-center">
            <p className="text-sm text-[hsl(var(--landing-muted))]">
              {t("auth.noAccount")}{" "}
              <Link to="/signup" className="text-[hsl(var(--hotel-orange))] font-medium hover:underline">{t("auth.startTrial")}</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
