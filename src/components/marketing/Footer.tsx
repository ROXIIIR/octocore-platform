import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import octoLogo from "@/assets/octo_rate.png";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function Footer() {
  const { t } = useTranslation();
  const [contactOpen, setContactOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setContactOpen(false);
    toast.success(t("contact.success") || "Message sent! We'll get back to you soon.");
  };

  return (
    <>
      <footer className="border-t border-[hsl(220_15%_14%)] bg-[hsl(220_20%_5%)]">
        <div className="container mx-auto px-4 lg:px-8 py-10 md:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
            <div>
              <Link to="/" className="flex items-center gap-2 mb-4">
                <img src={octoLogo} alt="OctoCore" className="h-8 w-8 rounded-lg object-contain" />
                <span className="text-lg font-bold font-display">OctoCore</span>
              </Link>
              <p className="text-sm text-muted-foreground">{t("footer.tagline")}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold mb-3">{t("footer.company")}</h4>
              <div className="space-y-2.5">
                <button
                  onClick={() => setContactOpen(true)}
                  className="block text-sm text-muted-foreground hover:text-foreground bg-transparent border-none cursor-pointer p-0"
                >
                  {t("nav.contact")}
                </button>
                <span className="block text-sm text-muted-foreground">{t("footer.privacy")}</span>
                <span className="block text-sm text-muted-foreground">{t("footer.terms")}</span>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold mb-3">{t("footer.connect")}</h4>
              <div className="space-y-2.5">
                <span className="block text-sm text-muted-foreground">hello@octocore.io</span>
                <span className="block text-sm text-muted-foreground">Twitter</span>
                <span className="block text-sm text-muted-foreground">LinkedIn</span>
              </div>
            </div>
          </div>
          <div className="border-t border-[hsl(220_15%_14%)] mt-8 pt-6 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} OctoCore. {t("footer.rights")}
          </div>
        </div>
      </footer>

      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("contact.title") || "Get in Touch"}</DialogTitle>
            <DialogDescription>{t("contact.subtitle") || "We'd love to hear from you."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="contact-name">{t("contact.name") || "Name"}</Label>
              <Input id="contact-name" required placeholder={t("contact.namePlaceholder") || "Your name"} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact-email">{t("contact.email") || "Email"}</Label>
              <Input id="contact-email" type="email" required placeholder={t("contact.emailPlaceholder") || "you@example.com"} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact-message">{t("contact.message") || "Message"}</Label>
              <Textarea id="contact-message" required rows={4} placeholder={t("contact.messagePlaceholder") || "How can we help?"} />
            </div>
            <Button type="submit" className="w-full bg-gradient-orange hover:opacity-90">
              {t("contact.send") || "Send Message"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}