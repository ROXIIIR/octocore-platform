// ============================================================
// MOCK DATA — OctoCore SaaS Platform
// ============================================================

// ---------- ADMIN DATA ----------
export const adminKPIs = {
  totalClients: 284,
  activeSubscriptions: 247,
  suspendedClients: 12,
  trialClients: 25,
  mrr: 18420,
  churn: 2.4,
  starterCount: 89,
  proCount: 112,
  businessCount: 46,
};

export const adminClients = [
  { id: "CLI-001", hotelName: "Grand Azure Resort", ownerName: "Maria Santos", email: "maria@grandazure.com", phone: "+351 912 345 678", plan: "business" as const, status: "active" as const, createdAt: "2025-01-15", lastActive: "2026-04-01", propertySize: 48, notes: "Premium client, very engaged" },
  { id: "CLI-002", hotelName: "Boutique Lumière", ownerName: "Jean-Pierre Moreau", email: "jp@boutiquelumiere.fr", phone: "+33 6 12 34 56 78", plan: "pro" as const, status: "active" as const, createdAt: "2025-03-22", lastActive: "2026-04-02", propertySize: 22, notes: "" },
  { id: "CLI-003", hotelName: "Villa Serena", ownerName: "Lucia Bianchi", email: "lucia@villaserena.it", phone: "+39 345 678 9012", plan: "starter" as const, status: "trialing" as const, createdAt: "2026-03-28", lastActive: "2026-04-01", propertySize: 8, notes: "Trial started last week" },
  { id: "CLI-004", hotelName: "Nordic Haven Hotel", ownerName: "Erik Lindström", email: "erik@nordichaven.se", phone: "+46 70 123 4567", plan: "pro" as const, status: "past_due" as const, createdAt: "2025-06-10", lastActive: "2026-03-25", propertySize: 35, notes: "Payment failed, follow up" },
  { id: "CLI-005", hotelName: "Sunset Bay Lodge", ownerName: "Amara Okafor", email: "amara@sunsetbay.co.za", phone: "+27 82 345 6789", plan: "starter" as const, status: "suspended" as const, createdAt: "2025-09-01", lastActive: "2026-02-14", propertySize: 12, notes: "Suspended due to non-payment" },
  { id: "CLI-006", hotelName: "The Kensington Arms", ownerName: "Oliver Whitfield", email: "oliver@kensingtonarms.co.uk", phone: "+44 7911 123456", plan: "business" as const, status: "active" as const, createdAt: "2024-11-05", lastActive: "2026-04-02", propertySize: 64, notes: "Flagship client, case study participant" },
  { id: "CLI-007", hotelName: "Casa del Mar", ownerName: "Carlos Ruiz", email: "carlos@casadelmar.es", phone: "+34 612 345 678", plan: "pro" as const, status: "active" as const, createdAt: "2025-05-17", lastActive: "2026-04-01", propertySize: 18, notes: "" },
  { id: "CLI-008", hotelName: "Alpine Retreat", ownerName: "Sophie Müller", email: "sophie@alpineretreat.ch", phone: "+41 79 234 5678", plan: "starter" as const, status: "active" as const, createdAt: "2025-12-01", lastActive: "2026-03-30", propertySize: 10, notes: "Interested in upgrading to Pro" },
];

export const adminAuditLogs = [
  { id: "LOG-001", timestamp: "2026-04-02 14:23:05", type: "admin_action" as const, actor: "Admin", target: "CLI-005", action: "Suspended client account", status: "success" as const, metadata: "Reason: Non-payment (3 months overdue)" },
  { id: "LOG-002", timestamp: "2026-04-02 13:15:22", type: "subscription_change" as const, actor: "System", target: "CLI-008", action: "Trial expiring in 3 days", status: "warning" as const, metadata: "Plan: Starter, Trial end: 2026-04-05" },
  { id: "LOG-003", timestamp: "2026-04-02 11:02:44", type: "auth_event" as const, actor: "maria@grandazure.com", target: "CLI-001", action: "User login", status: "success" as const, metadata: "IP: 203.0.113.42, Device: Chrome/macOS" },
  { id: "LOG-004", timestamp: "2026-04-01 22:45:10", type: "error" as const, actor: "System", target: "Billing Service", action: "Payment processing failed", status: "error" as const, metadata: "CLI-004: Card declined, Stripe error: card_declined" },
  { id: "LOG-005", timestamp: "2026-04-01 18:30:00", type: "subscription_change" as const, actor: "Admin", target: "CLI-007", action: "Upgraded plan from Starter to Pro", status: "success" as const, metadata: "Previous MRR impact: +€50" },
  { id: "LOG-006", timestamp: "2026-04-01 16:12:33", type: "conversion" as const, actor: "System", target: "CLI-003", action: "New trial signup", status: "success" as const, metadata: "Source: Google Ads, Plan: Starter" },
  { id: "LOG-007", timestamp: "2026-04-01 09:00:00", type: "admin_action" as const, actor: "Admin", target: "Platform", action: "Updated pricing page copy", status: "success" as const, metadata: "Changes applied to /pricing" },
  { id: "LOG-008", timestamp: "2026-03-31 14:55:18", type: "error" as const, actor: "System", target: "Email Service", action: "Failed to send welcome email", status: "error" as const, metadata: "Recipient: lucia@villaserena.it, Error: SMTP timeout" },
];

export const adminBillingHistory = [
  { id: "INV-001", client: "Grand Azure Resort", amount: 149, plan: "Business", status: "paid" as const, date: "2026-04-01", method: "Visa •••• 4242" },
  { id: "INV-002", client: "Boutique Lumière", amount: 79, plan: "Pro", status: "paid" as const, date: "2026-04-01", method: "Mastercard •••• 8888" },
  { id: "INV-003", client: "Nordic Haven Hotel", amount: 79, plan: "Pro", status: "failed" as const, date: "2026-04-01", method: "Visa •••• 1234" },
  { id: "INV-004", client: "The Kensington Arms", amount: 149, plan: "Business", status: "paid" as const, date: "2026-04-01", method: "Amex •••• 3456" },
  { id: "INV-005", client: "Casa del Mar", amount: 79, plan: "Pro", status: "paid" as const, date: "2026-04-01", method: "Visa •••• 7890" },
  { id: "INV-006", client: "Alpine Retreat", amount: 29, plan: "Starter", status: "paid" as const, date: "2026-04-01", method: "Mastercard •••• 5678" },
];

export const recentAdminActivity = [
  { time: "2 min ago", text: "New trial signup: Villa Serena", type: "conversion" },
  { time: "15 min ago", text: "Payment received from Grand Azure Resort", type: "billing" },
  { time: "1 hour ago", text: "Client suspended: Sunset Bay Lodge", type: "admin" },
  { time: "3 hours ago", text: "Plan upgraded: Casa del Mar → Pro", type: "subscription" },
  { time: "5 hours ago", text: "Failed payment: Nordic Haven Hotel", type: "error" },
];

// ---------- HOTEL OWNER DATA ----------
export const hotelKPIs = {
  todayArrivals: 6,
  todayDepartures: 4,
  currentGuests: 32,
  occupancyRate: 78,
  pendingReservations: 8,
  unreadMessages: 5,
  monthlyRevenue: 24680,
  totalRooms: 42,
};

export const hotelReservations = [
  { id: "RES-001", guestName: "James Mitchell", room: "Suite 201", roomId: "RM-001", checkIn: "2026-04-02", checkOut: "2026-04-05", nights: 3, status: "checked_in" as const, paymentStatus: "paid" as const, source: "Direct", amount: 890 },
  { id: "RES-002", guestName: "Sofia Andersson", room: "Deluxe 305", roomId: "RM-005", checkIn: "2026-04-02", checkOut: "2026-04-04", nights: 2, status: "confirmed" as const, paymentStatus: "paid" as const, source: "Booking.com", amount: 420 },
  { id: "RES-003", guestName: "Mohammed Al-Rashid", room: "Standard 102", roomId: "RM-010", checkIn: "2026-04-03", checkOut: "2026-04-07", nights: 4, status: "pending" as const, paymentStatus: "pending" as const, source: "Phone", amount: 560 },
  { id: "RES-004", guestName: "Elena Popova", room: "Suite 202", roomId: "RM-002", checkIn: "2026-03-30", checkOut: "2026-04-02", nights: 3, status: "checked_out" as const, paymentStatus: "paid" as const, source: "Expedia", amount: 870 },
  { id: "RES-005", guestName: "Thomas Weber", room: "Deluxe 301", roomId: "RM-004", checkIn: "2026-04-04", checkOut: "2026-04-06", nights: 2, status: "confirmed" as const, paymentStatus: "partial" as const, source: "Direct", amount: 440 },
  { id: "RES-006", guestName: "Yuki Tanaka", room: "Standard 105", roomId: "RM-012", checkIn: "2026-04-01", checkOut: "2026-04-03", nights: 2, status: "checked_in" as const, paymentStatus: "paid" as const, source: "Airbnb", amount: 280 },
  { id: "RES-007", guestName: "Isabella Costa", room: "Suite 203", roomId: "RM-003", checkIn: "2026-04-05", checkOut: "2026-04-09", nights: 4, status: "pending" as const, paymentStatus: "pending" as const, source: "Email", amount: 1200 },
  { id: "RES-008", guestName: "William Brown", room: "Standard 101", roomId: "RM-009", checkIn: "2026-03-28", checkOut: "2026-04-01", nights: 4, status: "canceled" as const, paymentStatus: "refunded" as const, source: "Direct", amount: 520 },
  { id: "RES-009", guestName: "Chloé Dubois", room: "Deluxe 302", roomId: "RM-006", checkIn: "2026-04-02", checkOut: "2026-04-05", nights: 3, status: "checked_in" as const, paymentStatus: "paid" as const, source: "Booking.com", amount: 630 },
  { id: "RES-010", guestName: "Henrik Johansson", room: "Standard 103", roomId: "RM-011", checkIn: "2026-04-06", checkOut: "2026-04-08", nights: 2, status: "confirmed" as const, paymentStatus: "paid" as const, source: "Direct", amount: 290 },
];

export const hotelRooms = [
  { id: "RM-001", name: "Suite 201", type: "Suite" as const, floor: 2, capacity: 3, price: 295, status: "occupied" as const, amenities: ["King Bed", "Sea View", "Jacuzzi", "Mini Bar", "Balcony"] },
  { id: "RM-002", name: "Suite 202", type: "Suite" as const, floor: 2, capacity: 2, price: 290, status: "available" as const, amenities: ["King Bed", "City View", "Mini Bar", "Balcony"] },
  { id: "RM-003", name: "Suite 203", type: "Suite" as const, floor: 2, capacity: 2, price: 300, status: "reserved" as const, amenities: ["King Bed", "Sea View", "Jacuzzi", "Mini Bar"] },
  { id: "RM-004", name: "Deluxe 301", type: "Deluxe" as const, floor: 3, capacity: 2, price: 220, status: "reserved" as const, amenities: ["Queen Bed", "City View", "Mini Bar"] },
  { id: "RM-005", name: "Deluxe 305", type: "Deluxe" as const, floor: 3, capacity: 2, price: 210, status: "occupied" as const, amenities: ["Queen Bed", "Garden View", "Mini Bar"] },
  { id: "RM-006", name: "Deluxe 302", type: "Deluxe" as const, floor: 3, capacity: 2, price: 210, status: "occupied" as const, amenities: ["Queen Bed", "Sea View"] },
  { id: "RM-007", name: "Deluxe 303", type: "Deluxe" as const, floor: 3, capacity: 3, price: 240, status: "available" as const, amenities: ["Queen Bed", "Sofa Bed", "City View"] },
  { id: "RM-008", name: "Deluxe 304", type: "Deluxe" as const, floor: 3, capacity: 2, price: 215, status: "maintenance" as const, amenities: ["Queen Bed", "Garden View"] },
  { id: "RM-009", name: "Standard 101", type: "Standard" as const, floor: 1, capacity: 2, price: 130, status: "available" as const, amenities: ["Double Bed", "City View"] },
  { id: "RM-010", name: "Standard 102", type: "Standard" as const, floor: 1, capacity: 2, price: 130, status: "reserved" as const, amenities: ["Double Bed", "Garden View"] },
  { id: "RM-011", name: "Standard 103", type: "Standard" as const, floor: 1, capacity: 2, price: 145, status: "available" as const, amenities: ["Twin Beds", "City View"] },
  { id: "RM-012", name: "Standard 105", type: "Standard" as const, floor: 1, capacity: 1, price: 140, status: "occupied" as const, amenities: ["Single Bed", "Garden View"] },
];

export const hotelGuests = [
  { id: "GST-001", name: "James Mitchell", email: "james.m@email.com", phone: "+1 555 123 4567", nationality: "United States", totalStays: 4, lastStay: "2026-04-02", notes: "Prefers high floor, allergic to feathers", tags: ["VIP", "Returning"] },
  { id: "GST-002", name: "Sofia Andersson", email: "sofia.a@email.com", phone: "+46 70 234 5678", nationality: "Sweden", totalStays: 1, lastStay: "2026-04-02", notes: "", tags: ["New"] },
  { id: "GST-003", name: "Mohammed Al-Rashid", email: "m.alrashid@email.com", phone: "+971 50 345 6789", nationality: "UAE", totalStays: 2, lastStay: "2026-04-03", notes: "Halal dietary requirements", tags: ["Returning"] },
  { id: "GST-004", name: "Elena Popova", email: "elena.p@email.com", phone: "+7 916 456 7890", nationality: "Russia", totalStays: 3, lastStay: "2026-04-02", notes: "Late checkout preferred", tags: ["Returning", "VIP"] },
  { id: "GST-005", name: "Thomas Weber", email: "t.weber@email.com", phone: "+49 171 567 8901", nationality: "Germany", totalStays: 1, lastStay: "2026-04-04", notes: "", tags: ["New"] },
  { id: "GST-006", name: "Yuki Tanaka", email: "yuki.t@email.com", phone: "+81 80 6789 0123", nationality: "Japan", totalStays: 2, lastStay: "2026-04-01", notes: "Vegetarian", tags: ["Returning"] },
  { id: "GST-007", name: "Isabella Costa", email: "isabella.c@email.com", phone: "+55 11 7890 1234", nationality: "Brazil", totalStays: 1, lastStay: "2026-04-05", notes: "", tags: ["New"] },
  { id: "GST-008", name: "Chloé Dubois", email: "chloe.d@email.com", phone: "+33 6 89 01 23 45", nationality: "France", totalStays: 5, lastStay: "2026-04-02", notes: "Loyalty program member, prefers room with balcony", tags: ["VIP", "Loyal"] },
];

export const hotelInboxMessages = [
  { id: "MSG-001", sender: "Sofia Andersson", subject: "Early check-in request", preview: "Hi, I was wondering if it would be possible to check in early around 11 AM? My flight arrives at 9:30.", time: "10 min ago", read: false, tag: "inquiry" as const },
  { id: "MSG-002", sender: "Mohammed Al-Rashid", subject: "Room upgrade inquiry", preview: "I'd like to inquire about the possibility of upgrading to a suite for my upcoming stay. What would be the additional cost?", time: "35 min ago", read: false, tag: "inquiry" as const },
  { id: "MSG-003", sender: "Booking.com", subject: "New reservation notification", preview: "A new reservation has been made through Booking.com for Deluxe 305, checking in April 8th.", time: "1 hour ago", read: false, tag: "booking" as const },
  { id: "MSG-004", sender: "Chloé Dubois", subject: "Thank you for the wonderful stay", preview: "I just wanted to send a quick note to thank you and your team for another wonderful stay. The room was perfect as always.", time: "2 hours ago", read: true, tag: "feedback" as const },
  { id: "MSG-005", sender: "James Mitchell", subject: "Extra pillows request", preview: "Could you please have two extra pillows sent to Suite 201? Thank you.", time: "3 hours ago", read: true, tag: "request" as const },
  { id: "MSG-006", sender: "Thomas Weber", subject: "Parking availability", preview: "Hello, I wanted to confirm that parking is available at the hotel. I'll be arriving by car.", time: "5 hours ago", read: true, tag: "inquiry" as const },
  { id: "MSG-007", sender: "Expedia", subject: "Cancellation notice", preview: "Reservation RES-011 has been canceled by the guest. No cancellation fee applies under your flexible policy.", time: "Yesterday", read: true, tag: "booking" as const },
  { id: "MSG-008", sender: "Isabella Costa", subject: "Special occasion arrangement", preview: "Hi! We'll be celebrating our anniversary during our stay. Could you arrange flowers and a bottle of champagne in the room?", time: "Yesterday", read: false, tag: "request" as const },
];

export const occupancyTrendData = [
  { month: "Oct", rate: 62 }, { month: "Nov", rate: 71 }, { month: "Dec", rate: 85 },
  { month: "Jan", rate: 58 }, { month: "Feb", rate: 64 }, { month: "Mar", rate: 74 },
  { month: "Apr", rate: 78 },
];

export const reservationsOverTimeData = [
  { month: "Oct", count: 124 }, { month: "Nov", count: 156 }, { month: "Dec", count: 198 },
  { month: "Jan", count: 112 }, { month: "Feb", count: 134 }, { month: "Mar", count: 168 },
  { month: "Apr", count: 142 },
];

export const revenueData = [
  { month: "Oct", revenue: 18200 }, { month: "Nov", revenue: 22400 }, { month: "Dec", revenue: 31200 },
  { month: "Jan", revenue: 16800 }, { month: "Feb", revenue: 19600 }, { month: "Mar", revenue: 23400 },
  { month: "Apr", revenue: 24680 },
];

export const bookingStatusMix = [
  { name: "Confirmed", value: 42, color: "hsl(152, 60%, 42%)" },
  { name: "Checked In", value: 32, color: "hsl(265, 70%, 50%)" },
  { name: "Pending", value: 18, color: "hsl(25, 95%, 53%)" },
  { name: "Canceled", value: 8, color: "hsl(0, 84%, 60%)" },
];

export const recentHotelActivity = [
  { time: "10 min ago", text: "Sofia Andersson sent a message", type: "message" },
  { time: "25 min ago", text: "James Mitchell checked in to Suite 201", type: "checkin" },
  { time: "1 hour ago", text: "New reservation from Booking.com", type: "reservation" },
  { time: "2 hours ago", text: "Elena Popova checked out from Suite 202", type: "checkout" },
  { time: "3 hours ago", text: "Room 304 marked for maintenance", type: "room" },
  { time: "5 hours ago", text: "Payment received: RES-006 — €280", type: "payment" },
];

// ---------- PRICING DATA ----------
export const pricingPlans = [
  {
    name: "Starter",
    price: 149,
    priceLabel: "€149",
    description: "For small properties getting started.",
    features: [
      "Up to 10 rooms",
      "Dashboard & calendar",
      "Reservations & guests",
      "Room management",
      "Inbox (WhatsApp / email)",
      "Basic reports",
      "Settings & email support",
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    price: 249,
    priceLabel: "€249",
    description: "For growing hotels that need more.",
    features: [
      "Everything in Starter",
      "Up to 25 rooms",
      "Marketing campaigns",
      "Public micro-page",
      "Priority reports",
      "Advanced reports & analytics",
    ],
    highlighted: true,
  },
  {
    name: "Business",
    price: null as number | null,
    priceLabel: "Custom",
    description: "For established properties at scale.",
    features: [
      "Everything in Pro",
      "Unlimited rooms",
      "API access",
      "Dedicated account manager",
      "Custom pricing & SLAs",
    ],
    highlighted: false,
  },
];

export const faqItems = [
  { q: "Is OctoCore suitable for small hotels?", a: "Absolutely. OctoCore is designed specifically for small and medium hospitality businesses — from 5-room guesthouses to 100+ room hotels. Our Starter plan is perfect for getting started, and you can scale up as you grow." },
  { q: "Can I manage all reservations in one place?", a: "Yes. OctoCore centralizes reservations from direct bookings, OTAs, phone calls, and emails into one clean dashboard. No more switching between platforms or risking double bookings." },
  { q: "Does it work on mobile?", a: "OctoCore is fully responsive and works beautifully on tablets and smartphones. Manage your hotel from anywhere — check arrivals while at breakfast, update room status from the lobby." },
  { q: "Can I upgrade or downgrade my plan later?", a: "Of course. You can change your plan anytime from your dashboard. Upgrades take effect immediately, and downgrades apply at the next billing cycle. No lock-in, no penalties." },
  { q: "Is setup complicated?", a: "Not at all. Most hotel owners are up and running within 30 minutes. Add your rooms, import your guest data, and start managing reservations right away. No technical knowledge required." },
  { q: "Can I track guests and room status easily?", a: "Yes. OctoCore provides a real-time view of every room's status and a complete guest CRM with stay history, preferences, and notes. Everything you need at a glance." },
  { q: "What kind of support do you offer?", a: "All plans include email support. Pro plans get priority responses, and Business plans include phone support plus a dedicated account manager. We're here to help you succeed." },
  { q: "Is my data secure?", a: "Security is our top priority. All data is encrypted in transit and at rest. We use enterprise-grade infrastructure with automated backups and comply with GDPR requirements." },
];
