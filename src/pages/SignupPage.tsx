import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import octoLogo from "@/assets/octo_rate.png";

export default function SignupPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [hotelName, setHotelName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const { error } = await signUp(email, password, `${firstName} ${lastName}`, hotelName);
    setIsLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Account created! Signing you in...");
      navigate("/hotel/dashboard");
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
          <h1 className="text-2xl font-bold font-display text-white">{t("auth.trialTitle")}</h1>
          <p className="text-sm text-[hsl(var(--landing-muted))] mt-1">{t("auth.trialSubtitle")}</p>
        </div>
        <div className="rounded-2xl border border-[hsl(var(--landing-card-border))] bg-[hsl(var(--landing-card))] p-8 shadow-premium-lg">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="first" className="text-white/80">{t("auth.firstName")}</Label><Input id="first" placeholder="Maria" value={firstName} onChange={e => setFirstName(e.target.value)} required className="bg-white/5 border-white/10 text-white placeholder:text-white/30" /></div>
              <div className="space-y-2"><Label htmlFor="last" className="text-white/80">{t("auth.lastName")}</Label><Input id="last" placeholder="Santos" value={lastName} onChange={e => setLastName(e.target.value)} required className="bg-white/5 border-white/10 text-white placeholder:text-white/30" /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="hotel" className="text-white/80">{t("auth.hotelName")}</Label><Input id="hotel" placeholder="Grand Azure Resort" value={hotelName} onChange={e => setHotelName(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30" /></div>
            <div className="space-y-2"><Label htmlFor="email" className="text-white/80">{t("auth.workEmail")}</Label><Input id="email" type="email" placeholder="maria@hotel.com" value={email} onChange={e => setEmail(e.target.value)} required className="bg-white/5 border-white/10 text-white placeholder:text-white/30" /></div>
            <div className="space-y-2"><Label htmlFor="password" className="text-white/80">{t("auth.password")}</Label><Input id="password" type="password" placeholder={t("auth.createPassword")} value={password} onChange={e => setPassword(e.target.value)} required className="bg-white/5 border-white/10 text-white placeholder:text-white/30" /></div>
            <Button type="submit" className="w-full bg-gradient-orange hover:opacity-90 text-white h-11" disabled={isLoading}>
              {isLoading ? t("auth.creatingAccount") : t("auth.createAccount")}
            </Button>
          </form>
          <div className="mt-5 space-y-2">
            {[t("auth.trialFree"), t("auth.noCreditCard"), t("auth.cancelAnytime")].map(txt => (
              <p key={txt} className="flex items-center gap-2 text-xs text-[hsl(var(--landing-muted))]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--hotel-success))]" />{txt}
              </p>
            ))}
          </div>
          <div className="mt-6 text-center">
            <p className="text-sm text-[hsl(var(--landing-muted))]">
              {t("auth.hasAccount")}{" "}
              <Link to="/login" className="text-[hsl(var(--hotel-orange))] font-medium hover:underline">{t("auth.signIn")}</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
