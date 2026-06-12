import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";
import { PlanGate } from "@/components/shared/PlanGate";
import NotFound from "./pages/NotFound.tsx";
import "@/i18n";

import MarketingLayout from "./layouts/MarketingLayout";
import AdminLayout from "./layouts/AdminLayout";
import HotelLayout from "./layouts/HotelLayout";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AcceptInvitePage from "./pages/AcceptInvitePage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminClients from "./pages/admin/AdminClients";
import AdminSubscriptions from "./pages/admin/AdminSubscriptions";
import AdminAuditTrail from "./pages/admin/AdminAuditTrail";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminMicroPages from "./pages/admin/AdminMicroPages";
import AdminLeads from "./pages/admin/AdminLeads";

import HotelDashboard from "./pages/hotel/HotelDashboard";
import HotelInbox from "./pages/hotel/HotelInbox";
import HotelReservations from "./pages/hotel/HotelReservations";
import HotelCalendar from "./pages/hotel/HotelCalendar";
import HotelRooms from "./pages/hotel/HotelRooms";
import HotelRoomEdit from "./pages/hotel/HotelRoomEdit";
import HotelGuests from "./pages/hotel/HotelGuests";
import HotelReports from "./pages/hotel/HotelReports";
import HotelSettings from "./pages/hotel/HotelSettings";
import HotelSubscription from "./pages/hotel/HotelSubscription";
import HotelMicroPage from "./pages/hotel/HotelMicroPage";
import HotelMarketing from "./pages/hotel/HotelMarketing";
import PublicMicroPage from "./pages/PublicMicroPage";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route element={<MarketingLayout />}>
                <Route path="/" element={<LandingPage />} />
              </Route>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/accept-invite" element={<AcceptInvitePage />} />
              <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminLayout /></ProtectedRoute>}>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="clients" element={<AdminClients />} />
                <Route path="subscriptions" element={<AdminSubscriptions />} />
                <Route path="audit-trail" element={<AdminAuditTrail />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="micro-pages" element={<AdminMicroPages />} />
                <Route path="leads" element={<AdminLeads />} />
              </Route>
              <Route path="/hotel" element={<ProtectedRoute requiredRole="hotel_owner"><HotelLayout /></ProtectedRoute>}>
                <Route path="dashboard" element={<HotelDashboard />} />
                <Route path="inbox" element={<HotelInbox />} />
                <Route path="reservations" element={<HotelReservations />} />
                <Route path="calendar" element={<HotelCalendar />} />
                <Route path="rooms" element={<HotelRooms />} />
                <Route path="rooms/:id" element={<HotelRoomEdit />} />
                <Route path="guests" element={<HotelGuests />} />
                <Route path="reports" element={<HotelReports />} />
                <Route path="settings" element={<HotelSettings />} />
                <Route path="subscription" element={<HotelSubscription />} />
                <Route path="subscriptions" element={<HotelSubscription />} />
                <Route path="micro-page" element={<PlanGate feature="micro_page"><HotelMicroPage /></PlanGate>} />
                <Route path="marketing" element={<PlanGate feature="marketing"><HotelMarketing /></PlanGate>} />
              </Route>
              <Route path="/:customPath" element={<PublicMicroPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
