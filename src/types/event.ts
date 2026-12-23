export type EventStatusTab = "upcoming" | "current" | "expired" | "support" | "deleted";

export interface QrCoordinates {
  qr_x: number;
  qr_y: number;
  qr_width: number;
  qr_height: number;
  image_width: number;
  image_height: number;
}

export type EventUserRef = { id?: number; name?: string; mobile?: string } | string | null;

export interface EventItem {
  id: number;
  title: string;
  name?: string;
  ar_title?: string;
  en_title?: string;
  address?: string;
  date: string;
  time?: string;
  send_date?: string;
  file?: string | null;
  video?: string | null;
  pdf?: string | null;
  image?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
  lng?: string | number | null;
  country_id?: number | string | null;
  country_code?: string | null;
  user_id?: number | string | null;
  assistant_id?: number | string | null;
  phone_setting_id?: number | string | null;
  sending_type?: string | null;
  send_type?: string | null;
  /** Custom WhatsApp template for invitations (overrides the default per type) */
  template_name?: string | null;
  template_type?: "image" | "pdf" | "video" | null;
  show_data_pdf?: string | number | boolean | null;
  congratulation_msg?: string | number | boolean | null;
  pdf_bottom?: number | null;
  qr_x?: number | null;
  qr_y?: number | null;
  qr_width?: number | null;
  qr_height?: number | null;
  image_width?: number | null;
  image_height?: number | null;
  showing_qr?: "yes" | "no" | string | null;
  enable_resend_again?: "yes" | "no" | string | null;
  have_reminder?: "yes" | "no" | string | null;
  can_replay_messages?: "yes" | "no" | string | null;
  name_qr?: number | string | null;
  number_qr?: number | string | null;
  resend_qr?: number | string | null;
  gender?: "male" | "female" | string | null;
  scan_gender?: "male" | "female" | string | null;
  color?: string | null;
  text_color?: string | null;
  employee_support_id?: number | string | null;
  is_reply_voice?: string | number | boolean | null;
  available?: number;
  deleted_at?: string | null;
  employee?: { id?: number; name?: string; role?: string } | null;
  scan_employee?: { id?: number; name?: string; mobile?: string; email?: string; pass?: string } | null;
  user?: EventUserRef;
  country?: { id: number; ar_name?: string; en_name?: string; name?: string; code?: string } | null;
}

export interface EventUserItem {
  id: number;
  event_id?: number;
  uu_id?: string;
  code?: string;
  name: string;
  mobile: string;
  users_count?: number;
  scan_count?: number;
  suit_num?: string | number | null;
  remember?: boolean | number | null;
  scan?: string | null;
  scan_at?: string[] | null;
  status?: string;
  is_accepted?: string | number;
  is_refused?: string | number;
  accept_time?: string | null;
  send_type?: string | null;
  qr?: string | null;
  chair_number?: string | null;
  message?: string | null;
  voice?: string | null;
}

export interface VisitorItem {
  id: number;
  name: string;
  mobile: string;
  users_count?: number;
  event_id?: number;
  custom_event_id?: number;
  status?: string;
  notes?: string;
}

export interface PrivateEventItem {
  id: number;
  title: string;
  date: string;
  time?: string;
  address?: string;
  file?: string | null;
  image?: string | null;
  video?: string | null;
  user_id?: number | null;
  assistant_id?: number | null;
  country_code?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
  /** Legacy AddPrivateinvitations.jsx sends the longitude as `lng` (not `long`) */
  lng?: string | number | null;
  available?: number;
  color?: string | null;
  text_color?: string | null;
  language?: string | null;
  name?: string | null;
  scan_gender?: string | null;
  scan_assistant_id?: number | string | null;
  employee_support_id?: number | string | null;
  /** all | watts | msg */
  send_type?: string | null;
  name_qr?: number | string | null;
  number_qr?: number | string | null;
  show_data_pdf?: string | number | boolean | null;
  congratulation_msg?: string | number | boolean | null;
  is_reply_voice?: string | number | boolean | null;
  pdf?: string | null;
  pdf_bottom?: number | string | null;
  qr_x?: number | null;
  qr_y?: number | null;
  qr_width?: number | null;
  qr_height?: number | null;
  image_width?: number | null;
  image_height?: number | null;
  deleted_at?: string | null;
  user?: EventUserRef;
}

export interface StandardEventReport {
  title?: string;
  address?: string;
  date?: string;
  apologize_msgs?: number;
  invitees?: number;
  qr?: number;
  confirm_attend?: number;
  apologize?: number;
  waiting?: number;
  not_confirm?: number;
  send_Qr?: number;
  is_remember?: number;
  not_remember?: number;
  congratulation_msgs?: number;
  not_attend?: number;
  confirm_web_users?: number;
  event_host?: number;
  faild_send?: number;
  congratulation_voice?: number;
}

export interface EventFamilyMember {
  id: number;
  name: string;
  mobile: string;
  scan_qr?: "yes" | "no" | string;
}

export interface EventPackageDetails {
  id?: number;
  user_name?: string;
  phone?: string;
  reservation_date?: string;
  date?: string;
  invitation_count?: number;
  package_price?: number | string;
  payment_type?: "cash" | "key_net" | string;
  is_paid?: "paid" | "not_paid" | string;
  /* Read-only event info also returned by GET /admin/events/:id/my-package (Item) */
  title?: string | null;
  image?: string | null;
  file?: string | null;
  video?: string | null;
  country?: string | null;
  country_code?: string | null;
  location?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
  address?: string | null;
  time?: string | null;
  showing_qr?: "yes" | "no" | string | null;
  add_by?: string | null;
  user_id?: number | string | null;
  assistant_id?: number | string | null;
  gender?: "male" | "female" | string | null;
  have_reminder?: "yes" | "no" | string | null;
  can_replay_messages?: "yes" | "no" | string | null;
  sent_remember?: "yes" | "no" | string | null;
  is_open?: "yes" | "no" | string | null;
  sending_type?: string | null;
  employee_gender?: string | null;
  color?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CustomEventReport {
  Item?: PrivateEventItem;
  visitors_count?: number;
  qr_count?: number;
  event_host?: number;
  congratulation_msg?: number;
  apologize_msg?: number;
  apologize_count?: number;
  confirm_count?: number;
  congratulation_voice?: number;
}

export interface EventLocationPayload {
  lat: string | number;
  long: string | number;
  address?: string;
}

export interface ScanDataResponse {
  event_id: number | string;
  user_name?: string;
  name?: string;
  mobile?: string;
  /** legacy Scanner.jsx fields */
  user_mobile?: string;
  event_family_name?: string;
  available?: number;
  users_count?: number;
  message?: string;
}

export interface ScanQrPayload {
  qr_id: string | number;
  users_count: number;
}

export interface ScanQrResponse {
  status?: boolean;
  message?: string;
  /** scan_qr returns { success: "تم عمل QR Scan بنجاح" } */
  success?: string;
  user?: EventUserItem;
  available?: number;
}

export interface GuestPortalEventDetails {
  id: number;
  title: string;
  name?: string;
  date: string;
  time?: string;
  address?: string;
  file?: string | null;
  video?: string | null;
  pdf?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
}

export interface GuestPortalResponse {
  event_user?: {
    id: number;
    code?: string;
    name?: string;
    users_count?: number | string;
    accept_count?: number | string;
    /** hold = waiting, attend = confirmed, not-attend = apologised */
    status?: string;
    /** Table/seat number (the old page read suit_num) */
    suit_num?: string | number | null;
    chair_number?: string | null;
    event?: GuestPortalEventDetails;
  };
  qr_row?: {
    uu_id?: string;
    /** The old page read the QR image from qr_link */
    qr_link?: string | null;
    qr?: string | null;
  };
  /** Present once the guest has accepted */
  accept_event?: unknown;
  apologize_messages?: {
    message?: string;
    reply?: Array<{ message?: string }>;
  };
  yes_receive_congratulation?: {
    message?: string;
    reply?: Array<{ message?: string }>;
  };
  event_voice?: string | null;
}

/** A reply from the event owner: the backend sends it as text, one object, or a list */
export type QrDetailsReply = string | { message?: string | null } | Array<{ message?: string | null }> | null;

export interface QrDetailsMessage {
  type?: string | null;
  name?: string | null;
  mobile?: string | null;
  message?: string | null;
  reply?: QrDetailsReply;
}

/** GET /qr_details/:code — the guest's pass, read-only (no event_user id or code to act with) */
export interface QrDetailsResponse {
  event_user?: {
    name?: string | null;
    mobile?: string | null;
    /** Seats allowed on this invitation */
    users_count?: number | string | null;
    /** Times the QR was scanned at the door */
    scan_count?: number | string | null;
    accept_count?: number | string | null;
    /** Table number; 0 when not assigned */
    suit_num?: number | string | null;
    event?: {
      title?: string | null;
      file?: string | null;
      lat?: string | number | null;
      long?: string | number | null;
      first_name?: string | null;
      last_name?: string | null;
      video?: string | null;
      pdf?: string | null;
      send_type?: string | null;
    } | null;
  } | null;
  qr_link?: string | null;
  accept_event?: {
    /** accept_event / refuse_event, null before any answer */
    action?: string | null;
    msg?: string | null;
    users_count?: number | string | null;
    new_users_count?: number | string | null;
  } | null;
  yes_receive_congratulation?: QrDetailsMessage | null;
  yes_reply_congratulation?: QrDetailsReply;
  apologize_messages?: QrDetailsMessage | null;
  check_receive_apology?: boolean;
  /** The guest may still answer the invitation */
  show_btns_status?: boolean;
  event_voice?: string | { voice?: string | null; file?: string | null } | null;
}

/** GET /custom_event_login/:userCode — private invitation guest (flat object, see old Eventlogincustom.jsx) */
export interface CustomGuestPortalResponse {
  id: number;
  uu_id?: string;
  custom_event_id?: number;
  name?: string;
  mobile?: string;
  users_count?: number;
  confirm_count?: number;
  apologize_count?: number;
  suit_num?: number | string | null;
  map?: string | null;
  qr?: string | null;
  congratulation_msg?: { msg?: string } | null;
  apologize_msg?: { msg?: string } | null;
  event_voice?: string | { voice?: string; file?: string } | null;
}
