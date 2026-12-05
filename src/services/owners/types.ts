export type AccountStatus = "inactive" | "pending" | "active";

export interface AccountStatusSummary {
  user_id?: number | null;
  username?: string | null;
  has_account?: boolean;
  is_active?: boolean;
  is_pending_verification?: boolean;
  account_status?: AccountStatus;
  account_status_label?: string;
}

export interface AccountWritePayload {
  create_account?: boolean;
  account_username?: string;
  account_password?: string;
  account_email?: string;
  account_status?: AccountStatus;
}

export interface SetAccountStatusResponse {
  message: string;
  email_sent: boolean;
  user_id: number | null;
  username: string | null;
  is_active: boolean;
  account_status: AccountStatus;
  account_status_label: string;
}

export interface OwnerShip {
  id: number;
  name: string;
  registration_number: string;
  active: boolean;
}

export interface OwnerCaptain {
  id: number;
  name: string;
  license_number: string;
}

export interface Owner extends AccountStatusSummary {
  id: number;
  full_name: string;
  owner_type: "individual" | "company" | string;
  contact_info?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  ships?: OwnerShip[];
  captains?: OwnerCaptain[];
  created_at?: string;
  updated_at?: string;
}

export interface CreateOwnerPayload extends AccountWritePayload {
  full_name: string;
  owner_type: "individual" | "company";
  contact_info?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export type { Captain, CreateCaptainPayload } from "../captains/types";
