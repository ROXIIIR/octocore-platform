
# Micro-Page Feature — Implementation Plan

## Phase 1: Database & Backend Foundation
1. **New tables via migration:**
   - `micro_pages` — stores page config, custom path, status (draft/published), sections JSON, AI knowledge JSON, reservation setup JSON, per client_id
   - `micro_page_leads` — stores reservation requests and chat leads (name, email, phone, dates, guests, notes, status: new/contacted/converted, source: chat/form)
   - `micro_page_conversations` — stores AI chat messages per session
   - RLS policies scoped to client_id (hotel owners see their own, admins see all)

2. **Edge function: `micro-page-chat`** — AI receptionist using Lovable AI, scoped to the hotel's knowledge base

3. **Unique path validation** — DB unique constraint + reserved words check

## Phase 2: Dashboard Module (Hotel Owner)
Add "Micro-Page" to hotel sidebar with 6 tabs:
1. **Overview** — status, URL, stats placeholders, quick actions
2. **Page Builder** — section-based editor (form fields, enable/disable/reorder sections)
3. **AI Knowledge** — structured fields + free text + behavior settings
4. **Reservation Setup** — configure which fields to collect, required/optional, confirmation message
5. **Preview** — desktop/mobile toggle, realistic preview
6. **Publish** — publish/unpublish, unsaved changes warning, copy URL

## Phase 3: Public Micro-Page
- Route: `/:customPath` — renders the published micro-page
- Premium dark-mode landing page with all enabled sections
- Sticky CTA button (mobile + desktop)
- WhatsApp button
- Simple reservation form
- AI chat widget (floating)

## Phase 4: Admin Visibility
- New admin page or tab showing micro-page status across clients

## Phase 5: Leads Management
- Hotel owner can view leads from their micro-page (reservation requests + chat leads)
- Status management (new → contacted → converted)

---

### Technical Notes
- Sections config stored as JSON in `micro_pages.sections` column
- AI knowledge stored as JSON in `micro_pages.ai_knowledge` column
- Custom path validated client-side + unique DB constraint
- AI chat uses Lovable AI gateway via edge function
- Public page is a new route in the React app, bypassing auth layouts
