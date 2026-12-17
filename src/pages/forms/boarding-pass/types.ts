export type QuestionType =
  | 'short_text'
  | 'text'
  | 'long_text'
  | 'textarea'
  | 'single-select'
  | 'multi-select'
  | 'dropdown'
  | 'phone'
  | 'email'
  | 'number'
  | 'date'
  | 'rating';

export type FormAnswerValue = string | string[] | number;
export type FormAnswers = Record<string, FormAnswerValue>;

export interface FormQuestion {
  id: string;
  title?: string;
  label?: string;
  type?: QuestionType | string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface PassMapping {
  passenger?: string;
  from?: string;
  to?: string;
  date?: string;
  travelClass?: string;
}

export interface FormMetadata {
  displayStyle?: string;
  passMapping?: PassMapping;
  syncToLeads?: boolean;
  successMessage?: string;
  redirectUrl?: string | null;
  formType?: string;
}

export interface FormRecord {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  isActive: boolean;
  metadata?: FormMetadata | null;
  schema?: {
    version?: number;
    questions?: FormQuestion[];
  } | null;
}

export interface SubmitFormResponse {
  success?: boolean;
  message?: string;
  redirectUrl?: string | null;
  responseId?: string;
  token?: string | null;
  user?: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
    [key: string]: unknown;
  } | null;
}

export interface ExtraDetailItem {
  id: string;
  label: string;
  value: string;
}
