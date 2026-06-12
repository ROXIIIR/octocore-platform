import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, CheckCircle2, Zap, CalendarDays, BedDouble, Users,
  Inbox, BarChart3, Settings, CreditCard, BookOpen, LayoutDashboard, Clock,
  MessageSquare, Shield, Phone, AlertTriangle, Layers, FileText,
  Lock, Headphones, ChevronRight, ArrowUp,
} from "lucide-react";
import { pricingPlans } from "@/data/mock-data";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { DottedBackground } from "@/components/marketing/DottedBackground";
import { useLeadCapture } from "@/components/lead-capture/LeadCaptureContext";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } }
};
const stagger = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
};

const sectionViewport = { once: true, amount: 0.1 as number };

const problemKeys = ["reservations", "overbooking", "manual", "communication", "visibility", "tools"] as const;
const problemIcons = [MessageSquare, Phone, CalendarDays, AlertTriangle, Layers, Zap];

const solutionKeys = ["reservations", "calendar", "guests", "rooms", "inbox", "reports"] as const;
const solutionIcons = [BookOpen, CalendarDays, Users, BedDouble, Inbox, BarChart3];

const stepKeys = ["setup", "manage", "operate", "monitor"] as const;

const featureKeys = ["dashboard", "reservations", "calendar", "rooms", "guests", "inbox", "reports", "settings", "subscription"] as const;
const featureIcons = [LayoutDashboard, BookOpen, CalendarDays, BedDouble, Users, Inbox, BarChart3, Settings, CreditCard];

const faqKeys = ["small", "centralized", "mobile", "upgrade", "setup", "tracking", "support", "security"] as const;

export default function LandingPage() {
  const { t } = useTranslation();
  const { openLeadModal } = useLeadCapture();

  return (
    <div className="landing-bg text-white">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <DottedBackground />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(25_95%_53%/0.08)_0%,transparent_60%)]" />
        <div className="container mx-auto px-4 lg:px-8 py-20 lg:py-32 relative">
          <motion.div initial="hidden" animate="visible" variants={stagger} className="max-w-3xl mx-auto text-center">
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full border bg-white/5 px-4 py-1.5 text-xs font-medium text-orange-400 mb-6 backdrop-blur-sm" style={{ borderColor: 'hsl(220 15% 18%)' }}>
              <Zap className="h-3.5 w-3.5" /> OctoCore · {t("hero.badge")}
            </motion.div>
            <motion.h1 variants={fadeUp} className="text-4xl md:text-5xl lg:text-[3.5rem] font-extrabold font-display tracking-tight leading-[1.1] mb-6">
              {t("hero.title")}
              <span className="text-gradient-orange">{t("hero.titleHighlight")}</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="text-lg md:text-xl max-w-2xl mx-auto mb-8" style={{ color: 'hsl(220 10% 60%)' }}>
              {t("hero.subtitle")}
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button size="lg" className="bg-gradient-orange hover:opacity-90 hover:scale-[1.03] text-white h-12 px-8 text-base rounded-full transition-all duration-200 shadow-lg hover:shadow-xl hover:shadow-orange-500/20" onClick={() => openLeadModal({ source: "hero_cta" })}>
                {t("nav.bookDemo")} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-8 text-base rounded-full border-white/20 text-white hover:bg-white/10 bg-transparent transition-all duration-200 hover:scale-[1.02]" onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })}>
                {t("howItWorks.label")} <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </motion.div>
            <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-10 text-sm" style={{ color: 'hsl(220 10% 55%)' }}>
              {[
                { icon: Zap, key: "trustSetup" },
                { icon: Shield, key: "trustNoTech" },
                { icon: Lock, key: "trustCentral" },
                { icon: Headphones, key: "trustModern" },
              ].map(item => (
                <span key={item.key} className="flex items-center gap-1.5">
                  <item.icon className="h-4 w-4 text-hotel-orange" />
                  {t(`hero.${item.key}`)}
                </span>
              ))}
            </motion.div>
          </motion.div>

          {/* Dashboard mockup */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mt-16 max-w-5xl mx-auto"
          >
            <div className="rounded-xl landing-card border p-4 md:p-6 landing-glow-orange transition-shadow duration-500 hover:shadow-[0_0_80px_hsl(25_95%_53%/0.12)]">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-3 w-3 rounded-full bg-red-500/60" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/60" />
                <div className="h-3 w-3 rounded-full bg-green-500/60" />
                <span className="text-xs ml-2" style={{ color: 'hsl(220 10% 50%)' }}>OctoCore — Dashboard</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: t("dashboard.hotel.todayArrivals"), value: "6", color: "text-hotel-purple" },
                  { label: t("dashboard.hotel.occupancyRate"), value: "78%", color: "text-hotel-orange" },
                  { label: t("dashboard.hotel.currentGuests"), value: "32", color: "text-green-400" },
                  { label: t("dashboard.hotel.pendingRes"), value: "8", color: "text-yellow-400" },
                ].map(kpi => (
                  <div key={kpi.label} className="rounded-lg p-3 transition-colors duration-300 hover:bg-[hsl(220_20%_11%)]" style={{ backgroundColor: 'hsl(220 20% 9%)' }}>
                    <p className="text-xs" style={{ color: 'hsl(220 10% 50%)' }}>{kpi.label}</p>
                    <p className={cn("text-xl font-bold font-display mt-1", kpi.color)}>{kpi.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="col-span-2 rounded-lg h-32 flex items-center justify-center text-xs border border-dashed" style={{ borderColor: 'hsl(220 15% 18%)', color: 'hsl(220 10% 40%)' }}>
                  {t("dashboard.hotel.occupancyTrend")}
                </div>
                <div className="rounded-lg h-32 flex items-center justify-center text-xs border border-dashed" style={{ borderColor: 'hsl(220 15% 18%)', color: 'hsl(220 10% 40%)' }}>
                  {t("dashboard.hotel.recentActivity")}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* PROBLEM */}
      <section id="problem" className="py-20 lg:py-28 landing-section-alt scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="text-center max-w-2xl mx-auto mb-14">
            <motion.p variants={fadeUp} className="text-sm font-semibold text-hotel-orange uppercase tracking-wider mb-3">{t("problem.label")}</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl md:text-4xl font-bold font-display tracking-tight mb-4">
              {t("problem.title")}
            </motion.h2>
            <motion.p variants={fadeUp} style={{ color: 'hsl(220 10% 55%)' }}>
              {t("problem.subtitle")}
            </motion.p>
          </motion.div>
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {problemKeys.map((key, i) => {
              const Icon = problemIcons[i];
              return (
                <motion.div key={key} variants={fadeUp} className="rounded-xl landing-card border p-6 glass-shimmer landing-card-hover transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/20">
                  <div className="rounded-lg p-2.5 w-fit mb-4" style={{ backgroundColor: 'hsl(var(--hotel-orange) / 0.1)' }}>
                    <Icon className="h-5 w-5 text-hotel-orange" />
                  </div>
                  <h3 className="font-semibold font-display mb-1.5">{t(`problem.items.${key}.title`)}</h3>
                  <p className="text-sm" style={{ color: 'hsl(220 10% 55%)' }}>{t(`problem.items.${key}.desc`)}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* SOLUTION */}
      <section id="solution" className="py-20 lg:py-28 scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="text-center max-w-2xl mx-auto mb-14">
            <motion.p variants={fadeUp} className="text-sm font-semibold text-hotel-purple uppercase tracking-wider mb-3">{t("solution.label")}</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl md:text-4xl font-bold font-display tracking-tight mb-4">
              {t("solution.title")}
            </motion.h2>
            <motion.p variants={fadeUp} style={{ color: 'hsl(220 10% 55%)' }}>
              {t("solution.subtitle")}
            </motion.p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="space-y-4">
              {solutionKeys.slice(0, 3).map((key, i) => {
                const Icon = solutionIcons[i];
                return (
                  <motion.div key={key} variants={fadeUp} className="rounded-xl landing-card border p-5 glass-shimmer landing-card-hover transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20 flex items-start gap-4">
                    <div className="rounded-lg p-2.5 shrink-0" style={{ backgroundColor: 'hsl(var(--hotel-purple) / 0.1)' }}>
                      <Icon className="h-5 w-5 text-hotel-purple" />
                    </div>
                    <div>
                      <h3 className="font-semibold font-display mb-1">{t(`solution.items.${key}.title`)}</h3>
                      <p className="text-sm" style={{ color: 'hsl(220 10% 55%)' }}>{t(`solution.items.${key}.desc`)}</p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* AI Chat Demo */}
            <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={fadeUp} className="rounded-xl landing-card border p-6 landing-glow-purple transition-shadow duration-500 hover:shadow-[0_0_80px_hsl(265_70%_50%/0.1)]">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-gradient-cta flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-hotel-purple font-semibold">{t("solution.chatDemo.title")}</p>
                  <p className="text-sm" style={{ color: 'hsl(220 10% 55%)' }}>{t("solution.chatDemo.subtitle")}</p>
                </div>
              </div>
              <div className="space-y-3 mb-4">
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold shrink-0">O</div>
                  <div className="rounded-lg p-3 text-sm" style={{ backgroundColor: 'hsl(220 20% 14%)', color: 'hsl(220 10% 70%)' }}>
                    {t("solution.chatDemo.guestMsg")}
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-gradient-orange flex items-center justify-center text-xs font-bold text-white shrink-0">H</div>
                  <div className="rounded-lg p-3 text-sm" style={{ backgroundColor: 'hsl(220 20% 14%)', color: 'hsl(220 10% 70%)' }}>
                    {t("solution.chatDemo.aiReply")}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {["lockCalendar", "generateDocs", "sendConfirm", "followRules"].map(key => (
                  <div key={key} className="rounded-lg p-3 flex items-start gap-2 transition-colors duration-200 hover:bg-[hsl(220_20%_11%)]" style={{ backgroundColor: 'hsl(220 20% 9%)' }}>
                    <FileText className="h-4 w-4 text-hotel-orange mt-0.5 shrink-0" />
                    <span className="text-xs" style={{ color: 'hsl(220 10% 60%)' }}>{t(`solution.chatDemo.${key}`)}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Solution benefits */}
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto mt-10">
            {solutionKeys.slice(0, 4).map((key, i) => {
              const benefitKeys = ["benefit1", "benefit2", "benefit3", "benefit4"] as const;
              return (
                <motion.div key={`benefit-${i}`} variants={fadeUp} className="rounded-lg p-4 flex items-start gap-3" style={{ backgroundColor: 'hsl(220 20% 9%)' }}>
                  <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5 shrink-0" />
                  <span className="text-sm" style={{ color: 'hsl(220 10% 70%)' }}>{t(`solution.benefits.${benefitKeys[i]}`)}</span>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-20 lg:py-28 landing-section-alt scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="text-center max-w-2xl mx-auto mb-14">
            <motion.p variants={fadeUp} className="text-sm font-semibold text-hotel-orange uppercase tracking-wider mb-3">{t("howItWorks.label")}</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl md:text-4xl font-bold font-display tracking-tight mb-4">
              {t("howItWorks.title")}
            </motion.h2>
            <motion.p variants={fadeUp} style={{ color: 'hsl(220 10% 55%)' }}>
              {t("howItWorks.subtitle")}
            </motion.p>
          </motion.div>
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {stepKeys.map((key, i) => (
              <motion.div key={key} variants={fadeUp} className="text-center group">
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-orange text-white font-bold font-display text-sm mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-orange-500/20">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="font-semibold font-display mb-2">{t(`howItWorks.steps.${key}.title`)}</h3>
                <p className="text-sm" style={{ color: 'hsl(220 10% 55%)' }}>{t(`howItWorks.steps.${key}.desc`)}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CASE STUDY */}
      <section id="use-case" className="py-20 lg:py-28 scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="max-w-5xl mx-auto">
            <motion.div variants={fadeUp} className="text-center mb-12">
              <p className="text-sm font-semibold text-hotel-orange uppercase tracking-wider mb-3">{t("caseStudy.label")}</p>
              <h2 className="text-3xl md:text-4xl font-bold font-display tracking-tight mb-4">{t("caseStudy.title")}</h2>
              <p style={{ color: 'hsl(220 10% 55%)' }}>{t("caseStudy.subtitle")}</p>
            </motion.div>

            <div className="grid lg:grid-cols-3 gap-6">
              <motion.div variants={fadeUp} className="lg:col-span-2 rounded-2xl landing-card border p-6 md:p-8 transition-all duration-300 hover:shadow-lg hover:shadow-black/20">
                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <span className="text-sm" style={{ color: 'hsl(220 10% 55%)' }}>{t("caseStudy.hotelType")}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium bg-hotel-orange/10 text-hotel-orange">
                    <Zap className="h-3 w-3" /> {t("caseStudy.timeframe")}
                  </span>
                </div>
                <h3 className="text-xl font-bold font-display mb-6">{t("caseStudy.headline")}</h3>

                <div className="grid sm:grid-cols-3 gap-4 mb-6">
                  {(["before", "after", "impact"] as const).map(col => (
                    <div key={col} className="rounded-lg p-4 transition-colors duration-200 hover:bg-[hsl(220_20%_11%)]" style={{ backgroundColor: 'hsl(220 20% 9%)', borderLeft: col === 'impact' ? '2px solid hsl(var(--hotel-orange))' : undefined }}>
                      <p className={cn("text-xs uppercase tracking-wider font-semibold mb-3", col === 'impact' ? 'text-hotel-orange' : '')} style={col !== 'impact' ? { color: 'hsl(220 10% 50%)' } : {}}>
                        {t(`caseStudy.${col}.label`)}
                      </p>
                      <ul className="space-y-2">
                        {[1, 2, 3, 4].map(n => {
                          const val = t(`caseStudy.${col}.item${n}`, { defaultValue: '' });
                          return val ? <li key={n} className="text-sm flex items-start gap-1.5" style={{ color: 'hsl(220 10% 65%)' }}>
                            <span className="text-hotel-orange mt-1">•</span>{val}
                          </li> : null;
                        })}
                      </ul>
                    </div>
                  ))}
                </div>

              </motion.div>

              {/* Demo CTA card */}
              <motion.div variants={fadeUp} className="glass-shimmer rounded-2xl landing-card border p-6 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/20">
                <div className="h-12 w-12 rounded-lg bg-hotel-orange/10 flex items-center justify-center mb-4">
                  <FileText className="h-6 w-6 text-hotel-orange" />
                </div>
                <h3 className="text-lg font-bold font-display mb-2">{t("caseStudy.demoCta.title")}</h3>
                <p className="text-sm mb-6 flex-1" style={{ color: 'hsl(220 10% 55%)' }}>{t("caseStudy.demoCta.desc")}</p>
                <Button className="w-full bg-gradient-orange hover:opacity-90 hover:scale-[1.02] text-white h-11 rounded-full transition-all duration-200" onClick={() => openLeadModal({ source: "case_study_cta" })}>
                  {t("nav.bookDemo")}
                </Button>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="functionalities" className="py-20 lg:py-28 landing-section-alt scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="text-center max-w-2xl mx-auto mb-14">
            <motion.p variants={fadeUp} className="text-sm font-semibold text-hotel-purple uppercase tracking-wider mb-3">{t("features.label")}</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl md:text-4xl font-bold font-display tracking-tight mb-4">
              {t("features.title")}
            </motion.h2>
          </motion.div>
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {featureKeys.map((key, i) => {
              const Icon = featureIcons[i];
              return (
                <motion.div key={key} variants={fadeUp} className="rounded-xl landing-card border p-5 glass-shimmer landing-card-hover transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20 flex items-start gap-4">
                  <div className="rounded-lg p-2.5 shrink-0" style={{ backgroundColor: 'hsl(var(--hotel-orange) / 0.1)' }}>
                    <Icon className="h-5 w-5 text-hotel-orange" />
                  </div>
                  <div>
                    <h3 className="font-semibold font-display mb-1">{t(`features.items.${key}.title`)}</h3>
                    <p className="text-sm" style={{ color: 'hsl(220 10% 55%)' }}>{t(`features.items.${key}.desc`)}</p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-20 lg:py-28 scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.h2
            initial="hidden"
            whileInView="visible"
            viewport={sectionViewport}
            variants={fadeUp}
            className="text-center text-3xl md:text-4xl font-bold font-display tracking-tight mb-14"
          >
            {t("pricing.title")}
          </motion.h2>
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {pricingPlans.map(plan => {
              const planKey = plan.name.toLowerCase() as "starter" | "pro" | "business";
              return (
                <motion.div key={plan.name} variants={fadeUp} className="relative">
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 bg-gradient-orange text-white text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap shadow-lg">
                      {t("pricing.popular")}
                    </div>
                  )}
                  <div className={cn(
                    "glass-shimmer rounded-2xl landing-card border p-6 md:p-8 flex flex-col h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/20",
                    plan.highlighted && "border-hotel-orange ring-2 ring-hotel-orange/20 landing-glow-orange"
                  )}>
                  <h3 className="text-lg font-bold font-display">{t(`pricing.plans.${planKey}.name`)}</h3>
                  <p className="text-sm mt-1 mb-4" style={{ color: 'hsl(220 10% 55%)' }}>{t(`pricing.plans.${planKey}.desc`)}</p>
                  <div className="mb-6">
                    {plan.price != null ? (
                      <>
                        <span className="text-4xl font-extrabold font-display">€{plan.price}</span>
                        <span style={{ color: 'hsl(220 10% 55%)' }}>{t("pricing.perMonth")}</span>
                      </>
                    ) : (
                      <span className="text-4xl font-extrabold font-display">{plan.priceLabel}</span>
                    )}
                  </div>
                  <ul className="space-y-2.5 mb-8 flex-1">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                        <span style={{ color: 'hsl(220 10% 70%)' }}>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => openLeadModal({ source: "pricing_cta", prefilledInterest: t(`pricing.plans.${planKey}.name`) + " plan" })}
                    className={cn(
                      "w-full h-11 rounded-full transition-all duration-200 hover:scale-[1.02]",
                      plan.highlighted ? "bg-gradient-orange hover:opacity-90 text-white hover:shadow-lg hover:shadow-orange-500/20" : "bg-white/10 hover:bg-white/20 text-white"
                    )}
                  >
                    {t("nav.startTrial")}
                  </Button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 lg:py-28 landing-section-alt scroll-mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="max-w-3xl mx-auto">
            <motion.div variants={fadeUp} className="text-center mb-12">
              <p className="text-sm font-semibold text-hotel-orange uppercase tracking-wider mb-3">{t("faq.label")}</p>
              <h2 className="text-3xl md:text-4xl font-bold font-display tracking-tight">{t("faq.title")}</h2>
            </motion.div>
            <motion.div variants={fadeUp}>
              <Accordion type="single" collapsible className="space-y-3">
                {faqKeys.slice(0, 6).map((key, i) => (
                  <AccordionItem key={i} value={`faq-${i}`} className="rounded-xl landing-card border px-6 transition-all duration-200 hover:border-[hsl(220_15%_22%)]">
                    <AccordionTrigger className="text-left font-medium hover:no-underline py-4">{t(`faq.items.${key}.q`)}</AccordionTrigger>
                    <AccordionContent className="text-sm pb-4" style={{ color: 'hsl(220 10% 55%)' }}>{t(`faq.items.${key}.a`)}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section id="contact" className="py-20 lg:py-28 relative overflow-hidden scroll-mt-20">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,hsl(25_95%_53%/0.1)_0%,transparent_60%)]" />
        <div className="container mx-auto px-4 lg:px-8 relative">
          <motion.div initial="hidden" whileInView="visible" viewport={sectionViewport} variants={stagger} className="text-center max-w-2xl mx-auto">
            <motion.h2 variants={fadeUp} className="text-3xl md:text-4xl font-bold font-display tracking-tight mb-4">
              {t("cta.title")}
            </motion.h2>
            <motion.p variants={fadeUp} className="mb-8" style={{ color: 'hsl(220 10% 55%)' }}>
              {t("cta.subtitle")}
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button onClick={() => openLeadModal({ source: "final_cta" })} size="lg" className="bg-gradient-orange hover:opacity-90 hover:scale-[1.03] text-white h-12 px-8 text-base rounded-full transition-all duration-200 shadow-lg hover:shadow-xl hover:shadow-orange-500/20">
                {t("nav.startTrial")} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button onClick={() => openLeadModal({ source: "final_cta", prefilledInterest: t("cta.talkSales") })} size="lg" variant="outline" className="h-12 px-8 text-base rounded-full border-white/20 text-white hover:bg-white/10 bg-transparent transition-all duration-200 hover:scale-[1.02]">
                {t("cta.talkSales")}
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>
      <ScrollToTop />
    </div>
  );
}

function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.2 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-7 right-24 z-[60] flex h-11 w-11 items-center justify-center rounded-full bg-orange-500/90 text-white shadow-lg backdrop-blur-sm hover:bg-orange-500 transition-colors"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
