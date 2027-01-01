/** Shapes of the Laravel API responses used by the admin app. */
import type { AttendanceStatus, NamedItem, RegisterStatus, Role } from "@heartsoul/shared";

/** Laravel's paginator. */
export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  from: number | null;
  to: number | null;
  total: number;
}

export interface Campus extends NamedItem {
  school_id: number;
  address: string | null;
  phone: string | null;
  email: string | null;
  head_teacher: string | null;
  curricula: NamedItem[];
}

export interface CampusWithCounts extends Campus {
  learner_count: number;
  class_count: number;
  teacher_count: number;
}

export interface School {
  id: number;
  name: string;
  code: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  head_teacher?: string | null;
  backfill_limit_days?: number | null;
  logo_url?: string | null;
  is_active: boolean;
  /** With campuses, every curriculum followed at any of them. */
  curricula: NamedItem[];
  levels: NamedItem[];
  /** The campuses this user manages; empty when the school has none. */
  campuses: Campus[];
  /** False for an Admin of only some campuses: they can't change the school itself. */
  can_manage: boolean;
  learner_count: number;
  class_count: number;
  teacher_count: number;
  today?: { rate: number | null } | null;
}

export interface Grade {
  id: number;
  name: string;
  curriculum_id: number;
  is_custom?: boolean;
  curriculum?: NamedItem | null;
}

export interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export interface Term {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
}

export interface Lookups {
  curricula: NamedItem[];
  levels: NamedItem[];
  grades: Grade[];
  academic_years: AcademicYear[];
}

export interface TeacherUser {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  is_active: boolean;
}

export interface Teacher {
  id: number;
  staff_no: string;
  campus_id: number | null;
  campus?: NamedItem | null;
  gender: string | null;
  user: TeacherUser;
  classes: NamedItem[];
}

export interface SchoolClass {
  id: number;
  name: string;
  stream: string | null;
  grade_id: number;
  campus_id: number | null;
  campus?: NamedItem | null;
  class_teacher_id: number | null;
  academic_year_id: number | null;
  learner_count: number;
  grade?: Grade | null;
  class_teacher?: { id: number; user: { name: string } } | null;
  academic_year?: NamedItem | null;
}

export interface LearnerGuardian {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  pivot?: { relationship: string | null; is_primary: boolean | number } | null;
}

export type LearnerStatus = "active" | "left" | "transferred";

export interface Learner {
  id: number;
  admission_no: string;
  first_name: string;
  last_name: string;
  full_name: string;
  gender: string | null;
  date_of_birth: string | null;
  status: LearnerStatus;
  school_class_id: number;
  school_class?: (NamedItem & { campus?: NamedItem | null }) | null;
  guardians: LearnerGuardian[];
}

export interface LearnerDetail {
  learner: Learner;
  attendance: {
    rate: number | null;
    present: number;
    absent: number;
    excused: number;
    entries: { date: string; status: AttendanceStatus; reason: string | null }[];
  } | null;
}

/** A register as the admin sees it (same endpoint the portal uses). */
export interface RegisterView {
  date: string;
  class: { id: number; name: string };
  register: {
    id: number;
    status: RegisterStatus;
    signed_by?: string | null;
    signed_at?: string | null;
  } | null;
  summary: Record<AttendanceStatus, number>;
  learners: { id: number; name: string; admission_no: string; status: AttendanceStatus | null; reason: string | null }[];
}

export interface TodayClass {
  class_id: number;
  class: string;
  campus: string | null;
  class_teacher: string | null;
  class_teacher_phone: string | null;
  register_status: "signed" | "draft" | "not_started";
  signed_at: string | null;
  present: number;
  absent: number;
  excused: number;
}

export interface SchoolToday {
  date: string;
  is_school_day: boolean;
  classes: TodayClass[];
}

export interface Admin {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Extract<Role, "admin" | "super_admin">;
  is_active: boolean;
  last_login_at: string | null;
  schools: NamedItem[];
  /** Single campuses, in schools not managed as a whole. */
  campuses: (NamedItem & { school_id: number; school?: NamedItem | null })[];
}

/** Shown once in TempPasswordModal after an account is created or reset. */
export interface TempPasswordInfo {
  name: string;
  login: string | null;
  password: string;
}

export interface ImportError {
  line: number;
  reference: string | null;
  messages: string[];
}

export interface ImportResult {
  total_rows: number;
  valid_rows: number;
  failed_rows: number;
  errors: ImportError[];
  credentials?: { staff_no: string; name: string; login: string; temporary_password: string }[];
}

export interface ImportBatch {
  id: number;
  type: string;
  file_name: string;
  success_rows: number;
  failed_rows: number;
  created_at: string;
  campus?: NamedItem | null;
  uploader?: { name: string } | null;
}

export interface AuditLog {
  id: number;
  action: string;
  created_at: string;
  user?: { name: string } | null;
  new_values: AuditValues | null;
}

export type AuditValues = Record<string, unknown> & {
  changes?: { learner_id: number; from: string; to: string }[];
};

export interface Holiday {
  id: number;
  date: string;
  name: string;
  school_id: number | null;
  school?: NamedItem | null;
}

export interface Calendar {
  academic_years: (AcademicYear & { terms: Term[] })[];
  holidays: Holiday[];
}

/* Reports */

export type DayMark = "P" | "A" | "E";

export interface Counts {
  present: number;
  absent: number;
  excused: number;
  rate: number | null;
}

export interface ReportBase {
  from: string;
  to: string;
  class?: NamedItem;
  school?: NamedItem;
  totals?: Counts;
}

export interface ClassReport extends ReportBase {
  school_days: string[];
  learners: (Counts & { learner_id: number; name: string; admission_no: string; days: Record<string, DayMark | null | undefined> })[];
}

export interface SchoolReport extends ReportBase {
  classes: (Counts & {
    class_id: number;
    class: string;
    campus: string | null;
    class_teacher: string | null;
    learners: number;
    registers_signed: number;
    registers_expected: number;
  })[];
}

export interface AbsenceReport extends ReportBase {
  threshold: number;
  learners: (Counts & { learner_id: number; name: string; admission_no: string; class: string; campus: string | null })[];
}

/* Website content (see frontend/docs/website-api.md) */

/** A title + body pair: home highlights, services, about values, partners and competitions. */
export interface Item {
  title: string;
  body: string;
}

/** Key "site": shared by every page (header, footer, contact details). */
export interface SiteSection {
  name: string;
  tagline: string;
  email: string;
  phone: string;
  location: string;
  hours: string;
  footer_text: string;
  /** Integer 3–30: how long each hero slide shows. */
  slide_seconds: number;
}

export interface HomeSection {
  hero_title: string;
  hero_body: string;
  hero_primary_label: string;
  hero_secondary_label: string;
  intro_title: string;
  intro_body: string;
  highlights_title: string;
  highlights: Item[];
}

export interface ServicesSection {
  title: string;
  intro: string;
  items: Item[];
}

export interface AboutSection {
  title: string;
  intro: string;
  story_title: string;
  story_body: string;
  values_title: string;
  values: Item[];
  partners_title: string;
  /** School name + levels or campuses. */
  partners: Item[];
  competitions_title: string;
  /** Date + venue. */
  competitions: Item[];
}

export interface Testimonial {
  /** Short version for the home page. */
  excerpt: string;
  quote: string;
  name: string;
  role: string;
  organisation: string;
}

export interface TestimonialsSection {
  title: string;
  intro: string;
  items: Testimonial[];
}

/** Heading of the Team page; the people are `team_members`. */
export interface TeamSection {
  title: string;
  intro: string;
}

export interface ContactSection {
  title: string;
  intro: string;
  subjects: string[];
}

/** The editable sections, by the key used in `PUT /website/{key}`. */
export interface WebsiteSections {
  site: SiteSection;
  home: HomeSection;
  services: ServicesSection;
  about: AboutSection;
  testimonials: TestimonialsSection;
  team: TeamSection;
  contact: ContactSection;
}

export type SectionKey = keyof WebsiteSections;

/** Public slide shape. */
export interface Slide {
  id: number;
  image_url: string;
  caption: string | null;
}

export interface AdminSlide extends Slide {
  is_active: boolean;
  sort_order: number;
}

/** Public team member shape. */
export interface TeamMember {
  id: number;
  name: string;
  role: string;
  bio: string | null;
  photo_url: string | null;
}

export interface AdminTeamMember extends TeamMember {
  is_active: boolean;
  sort_order: number;
}

/** `GET /website`: every section plus the active slides and team members. */
export interface WebsiteContent extends WebsiteSections {
  slides: Slide[];
  team_members: TeamMember[];
}
