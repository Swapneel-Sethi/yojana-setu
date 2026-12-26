import { SCHEMES, SCHEME_BY_ID } from "./schemes";
import type {
  Category,
  CheckStatus,
  CropType,
  EligibilityResult,
  Gender,
  HouseType,
  Occupation,
  Profile,
  RationCardType,
  Rule,
  RuleCheck,
  Scheme,
  SchoolType,
  SeasonType,
  Tri,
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
const TRI: Tri[] = ["yes", "no", "unknown"];
const RATION_CARDS: RationCardType[] = ["unknown", "None", "AAY", "PHH", "NFSA", "Other"];
const SCHOOL_TYPES: SchoolType[] = ["unknown", "government", "aided", "private"];
const CROPS: CropType[] = ["unknown", "none", "Paddy", "Wheat", "Maize", "Pulses", "Sugarcane"];
const SEASONS: SeasonType[] = ["unknown", "Kharif", "Rabi"];

function clamp(value: number, min: number, max: number, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === "string" && (allowed as string[]).includes(value)
    ? (value as T)
    : fallback;
}

function optionalNumber(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(Math.min(max, Math.max(min, n))) : null;
}

export function parseProfile(input: unknown): Profile {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;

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
    girlChildAge: optionalNumber(raw.girlChildAge, 0, 30),
    isStudent: raw.isStudent === true,
    studentMarks: optionalNumber(raw.studentMarks, 0, 100),
    hasExistingLpg: raw.hasExistingLpg === true,
    hasBusiness: raw.hasBusiness === true,
    disability: raw.disability === true,
    landInOwnName: oneOf(raw.landInOwnName, TRI, "unknown"),
    incomeTaxPayer: oneOf(raw.incomeTaxPayer, TRI, "unknown"),
    govtEmployee: oneOf(raw.govtEmployee, TRI, "unknown"),
    pensioner: oneOf(raw.pensioner, TRI, "unknown"),
    receivingPmkisan: oneOf(raw.receivingPmkisan, TRI, "unknown"),
    ekycCompleted: oneOf(raw.ekycCompleted, TRI, "unknown"),
    pmaygListed: oneOf(raw.pmaygListed, TRI, "unknown"),
    rationCardType: oneOf(raw.rationCardType, RATION_CARDS, "unknown"),
    daughterClass: optionalNumber(raw.daughterClass, 1, 12),
    schoolType: oneOf(raw.schoolType, SCHOOL_TYPES, "unknown"),
    district: typeof raw.district === "string" ? raw.district.trim().slice(0, 60) : "",
    crop: oneOf(raw.crop, CROPS, "unknown"),
    season: oneOf(raw.season, SEASONS, "unknown"),
  };
}

export const PROFILE_OPTIONS = {
  CATEGORIES,
  GENDERS,
  OCCUPATIONS,
  HOUSE_TYPES,
  STATES,
  TRI,
  RATION_CARDS,
  SCHOOL_TYPES,
  CROPS,
  SEASONS,
};

function isUnknownValue(value: unknown): boolean {
  return value === null || value === undefined || value === "" || value === "unknown";
}

function evaluateAtomic(rule: Rule, profile: Profile): CheckStatus {
  if (!rule.field) return "unknown";
  const actual = profile[rule.field];
  const expected = rule.value;

  if (isUnknownValue(actual)) return "unknown";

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
    case "notEmpty":
      return typeof actual === "string" && actual.trim().length > 0 ? "pass" : "unknown";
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
  if (scheme.id === "pmfby") missing.push("Sowing certificate / self-declaration, crop & land records");
  if (scheme.id === "visvas") missing.push("OBC & income certificate, PM-KISAN beneficiary proof");
  if (scheme.id.startsWith("bihar-balika") || scheme.id === "bihar-kanya-utthan") {
    missing.push("School/college enrolment proof, bank account of girl, MedhaSoft registration");
  }
  if (scheme.id === "bihar-vas-sthal") missing.push("Landless / houseless certificate, PMAY-G beneficiary proof");
  if (scheme.id === "pmay-g" && profile.pmaygListed !== "yes") {
    missing.push("SECC / PMAY-G permanent wait-list proof");
  }
  return missing;
}

export function evaluateScheme(profile: Profile, scheme: Scheme): EligibilityResult {
  const checks: RuleCheck[] = scheme.rules.map((rule) => {
    const status = evaluateRule(rule, profile);
    return {
      ruleId: rule.id,
      label: rule.label,
      status,
      reason: rule.reason,
      question: rule.question,
      sourceUrl: scheme.officialUrl,
      verifiedOn: scheme.verifiedOn,
      rule,
    };
  });
  const passed = checks.filter((c) => c.status === "pass").length;
  const failed = checks.filter((c) => c.status === "fail").length;
  const unknown = checks.filter((c) => c.status === "unknown").length;
  const weighted = (passed + unknown * 0.4) / Math.max(1, checks.length);
  const score = Math.round((failed > 0 ? 40 : 100) * weighted);
  const status: EligibilityResult["status"] =
    failed > 0 ? "not-eligible" : unknown > 0 ? "likely-eligible" : "eligible";
  const missingInfo = checks
    .filter((c) => c.status === "unknown")
    .map((c) => c.question ?? c.label);

  return {
    schemeId: scheme.id,
    schemeName: scheme.name,
    level: scheme.level,
    status,
    score,
    passed,
    failed,
    unknown,
    checks,
    missingInfo,
    benefit: scheme.benefit,
    benefitAmountInr: scheme.benefitAmountInr ?? 0,
    officialUrl: scheme.officialUrl,
    officialSource: scheme.officialSource,
    verifiedOn: scheme.verifiedOn,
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

export function buildApplicationPack(
  profile: Profile,
  result: EligibilityResult,
  generatedAt = ""
): string {
  const scheme = SCHEME_BY_ID.get(result.schemeId);
  if (!scheme) return "";
  const lines = [
    `# ${scheme.name} — Application Pack & Audit Record`,
    "",
    `Prepared for: ${profile.name} | ${profile.state} | Generated by Yojana Setu`,
    `Generated at: ${generatedAt || "on download"}`,
    `Scheme level: ${scheme.level}${scheme.state ? ` (${scheme.state})` : ""} | Rules verified on: ${scheme.verifiedOn}`,
    `Eligibility decision: ${result.status.toUpperCase()} (${result.score}% rule match — ${result.passed} pass, ${result.failed} fail, ${result.unknown} unknown)`,
    `Benefit: ${scheme.benefit}`,
    `Official portal: ${scheme.officialUrl}`,
    `Source: ${scheme.officialSource}`,
    "",
    "## Rule-by-Rule Eligibility Audit",
    ...result.checks.map(
      (c) =>
        `- [${c.status.toUpperCase()}] \`${c.ruleId}\` ${c.label} — ${c.reason} (source: ${c.sourceUrl}; verified: ${c.verifiedOn})`
    ),
    ...(result.missingInfo.length
      ? ["", "## Information Still Needed", ...result.missingInfo.map((q) => `- ${q}`)]
      : []),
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
    "## Audit Record",
    "```json",
    JSON.stringify(
      {
        generator: "Yojana Setu deterministic rule engine",
        rulesVerifiedOn: scheme.verifiedOn,
        profileInputs: profile,
        decision: result.status,
        score: result.score,
        ruleResults: result.checks.map((c) => ({
          ruleId: c.ruleId,
          status: c.status,
          sourceUrl: c.sourceUrl,
          verifiedOn: c.verifiedOn,
        })),
      },
      null,
      2
    ),
    "```",
    "",
    "## Verify Before Applying",
    "Rules change. Confirm current criteria, deadlines, and document lists on the official portal listed above.",
  ];
  return lines.join("\n");
}
