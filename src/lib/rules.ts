import { SCHEMES, SCHEME_BY_ID } from "./schemes";
import type {
  Category,
  CheckStatus,
  EligibilityResult,
  Gender,
  HouseType,
  Occupation,
  Profile,
  Rule,
  RuleCheck,
  Scheme,
} from "./types";

const CATEGORIES: Category[] = ["General", "SC", "ST", "OBC", "EWS", "Minority"];
const GENDERS: Gender[] = ["Female", "Male", "Other"];
const OCCUPATIONS: Occupation[] = [
  "farmer",
  "student",
  "salaried",
  "self-employed",
  "unorganised-worker",
  "artisan",
  "street-vendor",
  "homemaker",
  "unemployed",
];
const HOUSE_TYPES: HouseType[] = ["pucca", "kutcha", "homeless"];
const STATES = [
  "Bihar", "Uttar Pradesh", "Maharashtra", "Madhya Pradesh", "Rajasthan",
  "West Bengal", "Tamil Nadu", "Karnataka", "Gujarat", "Odisha", "Kerala",
  "Punjab", "Haryana", "Andhra Pradesh", "Telangana", "Jharkhand",
  "Assam", "Chhattisgarh", "Delhi", "Other",
];

function clamp(value: number, min: number, max: number, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === "string" && (allowed as string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function parseProfile(input: unknown): Profile {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const girlChildAge =
    raw.girlChildAge === null || raw.girlChildAge === "" || raw.girlChildAge === undefined
      ? null
      : Math.round(clamp(Number(raw.girlChildAge), 0, 30, 0));
  const studentMarks =
    raw.studentMarks === null || raw.studentMarks === "" || raw.studentMarks === undefined
      ? null
      : Math.round(clamp(Number(raw.studentMarks), 0, 100, 0));

  return {
    name: typeof raw.name === "string" ? raw.name.trim().slice(0, 60) || "Applicant" : "Applicant",
    age: Math.round(clamp(Number(raw.age), 1, 110, 30)),
    state: typeof raw.state === "string" && STATES.includes(raw.state) ? raw.state : "Bihar",
    gender: oneOf(raw.gender, GENDERS, "Male"),
    occupation: oneOf(raw.occupation, OCCUPATIONS, "farmer"),
    annualIncome: Math.round(clamp(Number(raw.annualIncome), 0, 10_000_000, 150_000)),
    familySize: Math.round(clamp(Number(raw.familySize), 1, 30, 4)),
    category: oneOf(raw.category, CATEGORIES, "OBC"),
    landAcres: clamp(Number(raw.landAcres), 0, 100, 0),
    hasBankAccount: raw.hasBankAccount !== false,
    hasAadhaar: raw.hasAadhaar !== false,
    houseType: oneOf(raw.houseType, HOUSE_TYPES, "kutcha"),
    hasGirlChild: raw.hasGirlChild === true,
    girlChildAge,
    isStudent: raw.isStudent === true,
    studentMarks,
    hasExistingLpg: raw.hasExistingLpg === true,
    hasBusiness: raw.hasBusiness === true,
    disability: raw.disability === true,
  };
}

export const PROFILE_OPTIONS = { CATEGORIES, GENDERS, OCCUPATIONS, HOUSE_TYPES, STATES };

function evaluateAtomic(rule: Rule, profile: Profile): CheckStatus {
  if (!rule.field) return "unknown";
  const actual = profile[rule.field];
  const expected = rule.value;

  switch (rule.op) {
    case "isTrue":
      return actual === true ? "pass" : "fail";
    case "isFalse":
      return actual === false ? "pass" : "fail";
    case "eq":
      return actual === expected ? "pass" : "fail";
    case "neq":
      return actual !== expected ? "pass" : "fail";
    case "gte":
      return typeof actual === "number" && typeof expected === "number"
        ? actual >= expected ? "pass" : "fail"
        : "unknown";
    case "lte":
      return typeof actual === "number" && typeof expected === "number"
        ? actual <= expected ? "pass" : "fail"
        : "unknown";
    case "gt":
      return typeof actual === "number" && typeof expected === "number"
        ? actual > expected ? "pass" : "fail"
        : "unknown";
    case "lt":
      return typeof actual === "number" && typeof expected === "number"
        ? actual < expected ? "pass" : "fail"
        : "unknown";
    case "in":
      return Array.isArray(expected) && expected.includes(actual as string | number)
        ? "pass"
        : "fail";
    default:
      return "unknown";
  }
}

function evaluateRule(rule: Rule, profile: Profile): CheckStatus {
  if (rule.alternatives?.length) {
    const statuses = rule.alternatives.map((r) => evaluateRule(r, profile));
    if (statuses.includes("pass")) return "pass";
    if (statuses.every((s) => s === "fail")) return "fail";
    return "unknown";
  }
  return evaluateAtomic(rule, profile);
}

function missingDocuments(profile: Profile, scheme: Scheme): string[] {
  const missing: string[] = [];
  const docs = scheme.documents.join(" ").toLowerCase();
  if (docs.includes("aadhaar") && !profile.hasAadhaar) missing.push("Aadhaar card");
  if (docs.includes("bank") && !profile.hasBankAccount) missing.push("Bank passbook with IFSC");
  if (scheme.id === "pm-kisan" || scheme.id === "kcc") {
    if (profile.landAcres <= 0) missing.push("Land records (Khatauni / RoR / Patta)");
  }
  if (scheme.id === "sukanya" && profile.hasGirlChild) missing.push("Birth certificate of girl child");
  if (scheme.id === "nsp-postmatric") missing.push("Income certificate, caste certificate, mark sheet, bonafide certificate");
  if (scheme.id === "pm-svanidhi") missing.push("Vending certificate from Urban Local Body");
  if (scheme.id === "mudra" || scheme.id === "standup-india") missing.push("Business plan / project report");
  return missing;
}

export function evaluateScheme(profile: Profile, scheme: Scheme): EligibilityResult {
  const checks: RuleCheck[] = scheme.rules.map((rule) => ({
    label: rule.label,
    status: evaluateRule(rule, profile),
    reason: rule.reason,
    rule,
  }));
  const passed = checks.filter((c) => c.status === "pass").length;
  const failed = checks.filter((c) => c.status === "fail").length;
  const unknown = checks.filter((c) => c.status === "unknown").length;
  const weighted = (passed + unknown * 0.4) / Math.max(1, checks.length);
  const score = Math.round((failed > 0 ? 40 : 100) * weighted);
  const status: EligibilityResult["status"] =
    failed > 0 ? "not-eligible" : unknown > 0 ? "likely-eligible" : "eligible";

  return {
    schemeId: scheme.id,
    schemeName: scheme.name,
    status,
    score,
    passed,
    failed,
    unknown,
    checks,
    benefit: scheme.benefit,
    benefitAmountInr: scheme.benefitAmountInr ?? 0,
    officialUrl: scheme.officialUrl,
    officialSource: scheme.officialSource,
    missingDocuments: missingDocuments(profile, scheme),
    documents: scheme.documents,
    applicationSteps: scheme.applicationSteps,
  };
}

const RANK = { eligible: 0, "likely-eligible": 1, "not-eligible": 2 };

export function evaluateAll(profile: Profile): EligibilityResult[] {
  return SCHEMES.map((s) => evaluateScheme(profile, s)).sort(
    (a, b) =>
      RANK[a.status] - RANK[b.status] ||
      b.score - a.score ||
      b.benefitAmountInr - a.benefitAmountInr
  );
}

export function buildApplicationPack(profile: Profile, result: EligibilityResult): string {
  const scheme = SCHEME_BY_ID.get(result.schemeId);
  if (!scheme) return "";
  const lines = [
    `# ${scheme.name} — Application Pack`,
    "",
    `Prepared for: ${profile.name} | ${profile.state} | Generated by Yojana Setu`,
    `Eligibility: ${result.status.toUpperCase()} (${result.score}% rule match)`,
    `Benefit: ${scheme.benefit}`,
    `Official portal: ${scheme.officialUrl}`,
    `Source: ${scheme.officialSource}`,
    "",
    "## Eligibility Check",
    ...result.checks.map((c) => `- [${c.status.toUpperCase()}] ${c.label} — ${c.reason}`),
    "",
    "## Documents to Gather",
    ...scheme.documents.map((d, i) => `${i + 1}. ${d}`),
    ...(result.missingDocuments.length
      ? ["", "**Still missing:**", ...result.missingDocuments.map((d) => `- ${d}`)]
      : []),
    "",
    "## Step-by-Step Application",
    ...scheme.applicationSteps.map((s, i) => `${i + 1}. ${s}`),
    "",
    "## Verify Before Applying",
    "Rules change. Confirm current criteria, deadlines, and document lists on the official portal listed above.",
  ];
  return lines.join("\n");
}
