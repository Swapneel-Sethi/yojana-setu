export type Occupation =
  | "farmer"
  | "student"
  | "salaried"
  | "self-employed"
  | "unorganised-worker"
  | "artisan"
  | "street-vendor"
  | "homemaker"
  | "unemployed";

export type Category = "General" | "SC" | "ST" | "OBC" | "EWS" | "Minority";
export type HouseType = "pucca" | "kutcha" | "homeless";
export type Gender = "Female" | "Male" | "Other";

export interface Profile {
  name: string;
  age: number;
  state: string;
  gender: Gender;
  occupation: Occupation;
  annualIncome: number;
  familySize: number;
  category: Category;
  landAcres: number;
  hasBankAccount: boolean;
  hasAadhaar: boolean;
  houseType: HouseType;
  hasGirlChild: boolean;
  girlChildAge: number | null;
  isStudent: boolean;
  studentMarks: number | null;
  hasExistingLpg: boolean;
  hasBusiness: boolean;
  disability: boolean;
}

export type RuleField = keyof Profile;
export type RuleOp =
  | "eq"
  | "neq"
  | "gte"
  | "lte"
  | "lt"
  | "gt"
  | "in"
  | "isTrue"
  | "isFalse"
  | "any";

export interface Rule {
  field?: RuleField;
  op: RuleOp;
  value?: string | number | (string | number)[];
  label: string;
  reason: string;
  alternatives?: Rule[];
}

export interface Scheme {
  id: string;
  name: string;
  shortName: string;
  ministry: string;
  level: "Central" | "State";
  domain: string;
  benefit: string;
  benefitAmountInr?: number;
  description: string;
  officialUrl: string;
  officialSource: string;
  tags: string[];
  documents: string[];
  applicationSteps: string[];
  rules: Rule[];
}

export type CheckStatus = "pass" | "fail" | "unknown";

export interface RuleCheck {
  label: string;
  status: CheckStatus;
  reason: string;
  rule: Rule;
}

export interface EligibilityResult {
  schemeId: string;
  schemeName: string;
  status: "eligible" | "likely-eligible" | "not-eligible";
  score: number;
  passed: number;
  failed: number;
  unknown: number;
  checks: RuleCheck[];
  benefit: string;
  benefitAmountInr: number;
  officialUrl: string;
  officialSource: string;
  missingDocuments: string[];
  documents: string[];
  applicationSteps: string[];
}

export interface TraceEvent {
  type: "status" | "plan" | "tool_start" | "tool_result" | "final" | "error";
  step: number;
  label: string;
  detail: string;
  tool?: string;
  args?: Record<string, unknown>;
  result?: unknown;
  elapsedMs: number;
}

export interface AgentResponse {
  profile: Profile;
  matches: EligibilityResult[];
  summary: string;
  nextSteps: string[];
  citations: { schemeName: string; url: string; label: string }[];
  toolsUsed: string[];
  provider: string;
  elapsedMs: number;
  trace: TraceEvent[];
}
