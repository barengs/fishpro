export interface LoginCredentials {
  username: string;
  password: string;
  remember_me?: boolean;
}

export interface UserProfile {
  id?: number;
  owner_id?: number;
  captain_id?: number;
  type?: string;
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  department?: string;
  position?: string;
  owner_type?: string;
  address?: string;
  contact_info?: string;
  license_number?: string;
  years_of_experience?: number;
  auto_lock_minutes?: number;
  avatar?: string | null;
  avatar_url?: string | null;
}

export interface UserPermittedMenu {
  name: string;
  url: string;
  icon?: string;
  can_view?: boolean;
  can_create?: boolean;
  can_edit?: boolean;
  can_delete?: boolean;
}

export interface RoleAvatarPayload {
  role: string;
  label: string;
  bg_hex: string;
  svg: string;
}

export interface LoginResponse {
  token: string;
  refresh_token?: string;
  user_id: number;
  username: string;
  user_as: "superadmin" | "admin" | "owner" | "captain" | "regulator" | "user";
  roles: string[];
  is_superuser?: boolean;
  auto_lock_minutes?: number;
  avatar?: string | null;
  avatar_url?: string | null;
  role_avatar?: RoleAvatarPayload | null;
  profile?: UserProfile;
  menus?: UserPermittedMenu[];
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  role?: "owner" | "captain" | "admin" | string;
  full_name?: string;
  phone?: string;
  contact_info?: string;
  address?: string;
  ship_code?: string;
  license_number?: string;
  years_of_experience?: number;
  owner_type?: "individual" | "company";
}

export interface RegisterResponse {
  token?: string;
  refresh_token?: string;
  pending_verification?: boolean;
  is_active?: boolean;
  message?: string;
  user_id: number;
  username: string;
  role: string;
  role_avatar?: RoleAvatarPayload | null;
  profile?: UserProfile;
}

export interface StoredUser {
  id: number;
  username: string;
  role: string;
  roles?: string[];
  is_superuser?: boolean;
  avatar?: string | null;
  avatar_url?: string | null;
  role_avatar?: RoleAvatarPayload | null;
  profile?: UserProfile;
  menus?: UserPermittedMenu[];
}

export interface RefreshTokenResponse {
  token: string;
  refresh_token: string;
}

export interface PasswordResetRequestPayload {
  identifier: string;
}

export interface PasswordResetRequestResponse {
  success: boolean;
  message: string;
  identifier: string;
  masked_email?: string;
  otp_preview?: string;
}

export interface PasswordResetVerifyPayload {
  identifier: string;
  otp: string;
}

export interface PasswordResetVerifyResponse {
  success: boolean;
  message: string;
  reset_token: string;
}

export interface PasswordResetConfirmPayload {
  identifier?: string;
  otp?: string;
  reset_token?: string;
  new_password: string;
  confirm_password: string;
}

export interface PasswordResetConfirmResponse {
  success: boolean;
  message: string;
}

export interface UpdateProfilePayload {
  full_name?: string;
  email?: string;
  phone?: string;
  department?: string;
  position?: string;
  owner_type?: "individual" | "company";
  address?: string;
  contact_info?: string;
  years_of_experience?: number;
  auto_lock_minutes?: number;
  avatar?: string | null;
  avatar_url?: string | null;
}

export interface ProfileResponse {
  status: string;
  message?: string;
  user_id: number;
  username: string;
  email: string;
  role: string;
  roles?: string[];
  is_superuser?: boolean;
  auto_lock_minutes?: number;
  role_avatar?: RoleAvatarPayload | null;
  profile: UserProfile;
  menus?: UserPermittedMenu[];
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

