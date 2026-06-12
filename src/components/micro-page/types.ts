export interface MicroPageSection {
  id: string;
  label: string;
  enabled: boolean;
  content: Record<string, any>;
}

export interface AIKnowledge {
  business_description: string;
  location: string;
  amenities: string[];
  room_types: string[];
  pricing_info: string;
  check_in_time: string;
  check_out_time: string;
  policies: string;
  faqs: { question: string; answer: string }[];
  contact_info: string;
  free_text: string;
}

export interface AISettings {
  tone: "friendly" | "professional";
  style: "short" | "detailed";
  sales_intent: "low" | "medium" | "high";
}

export interface ReservationConfig {
  fields: string[];
  required: string[];
  confirmation_message: string;
}

export interface MicroPageData {
  id: string;
  client_id: string;
  custom_path: string;
  status: "draft" | "published";
  sections: MicroPageSection[];
  ai_knowledge: AIKnowledge;
  ai_settings: AISettings;
  reservation_config: ReservationConfig;
  whatsapp_number: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
