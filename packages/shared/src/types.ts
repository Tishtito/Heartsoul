/** Data shapes shared by the admin app and the teacher portal (as returned by the Laravel API). */

export type Role = "super_admin" | "admin" | "teacher";

export type AttendanceStatus = "present" | "absent" | "excused";

/** `null` when no register has been started for the day. */
export type RegisterStatus = "draft" | "signed" | null | undefined;

export interface User {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: Role;
  role_label: string;
  must_change_password: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Guardian {
  name: string;
  phone: string;
  relationship?: string | null;
}

export interface NamedItem {
  id: number;
  name: string;
}
