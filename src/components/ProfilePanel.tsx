"use client";

import { DEMO_PROFILES } from "@/lib/demo";
import { PROFILE_OPTIONS } from "@/lib/rules";
import type { Profile } from "@/lib/types";

interface Props {
  profile: Profile;
  activeDemo: string | null;
  running: boolean;
  onChange: (profile: Profile) => void;
  onSelectDemo: (id: string) => void;
  onRun: () => void;
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 border border-border-light px-3 py-2.5 cursor-pointer hover:border-hairline">
      <span className="text-[13px] text-ink">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#17171c] cursor-pointer shrink-0"
      />
    </label>
  );
}

export default function ProfilePanel({
  profile,
  activeDemo,
  running,
  onChange,
  onSelectDemo,
  onRun,
}: Props) {
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  return (
    <section aria-label="Applicant profile" className="bg-canvas border border-border-light rounded-lg p-8 flex flex-col gap-8">
      <div>
        <p className="mono-label text-slate">01 / Citizen profile</p>
        <h2 className="feature-heading mt-2">Start with a person, not a prompt.</h2>
        <p className="text-sm text-body-muted mt-2 leading-relaxed">
          Select a reference citizen or edit any field. The agent reads only these facts.
        </p>
      </div>

      <div>
        {DEMO_PROFILES.map((demo) => {
          const active = activeDemo === demo.id;
          return (
            <button
              key={demo.id}
              type="button"
              onClick={() => onSelectDemo(demo.id)}
              aria-pressed={active}
              className={`research-row w-full text-left px-3 py-4 flex items-center justify-between gap-3 ${
                active ? "bg-soft-stone" : ""
              }`}
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 flex-wrap">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ background: demo.accent }} />
                  <span className="text-[15px] font-medium text-ink">{demo.title}</span>
                  {active && <span className="mono-label text-[9px] text-primary">Active</span>}
                </span>
                <span className="block text-[13px] text-body-muted mt-1 pl-4">{demo.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-hairline pt-6 space-y-4">
        <p className="mono-label text-[11px] text-slate">Edit attributes</p>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="field-label" htmlFor="p-name">Full name</label>
            <input id="p-name" className="input-field" value={profile.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="p-age">Age</label>
            <input id="p-age" type="number" min={1} max={110} className="input-field" value={profile.age} onChange={(e) => set("age", Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label" htmlFor="p-gender">Gender</label>
            <select id="p-gender" className="input-field" value={profile.gender} onChange={(e) => set("gender", e.target.value as Profile["gender"])}>
              {PROFILE_OPTIONS.GENDERS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="p-state">State</label>
            <select id="p-state" className="input-field" value={profile.state} onChange={(e) => set("state", e.target.value)}>
              {PROFILE_OPTIONS.STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="p-category">Category</label>
            <select id="p-category" className="input-field" value={profile.category} onChange={(e) => set("category", e.target.value as Profile["category"])}>
              {PROFILE_OPTIONS.CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="field-label" htmlFor="p-occupation">Occupation</label>
            <select id="p-occupation" className="input-field" value={profile.occupation} onChange={(e) => set("occupation", e.target.value as Profile["occupation"])}>
              {PROFILE_OPTIONS.OCCUPATIONS.map((o) => (
                <option key={o} value={o}>{o.replace(/-/g, " ")}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="p-income">Annual income (₹)</label>
            <input id="p-income" type="number" min={0} step={10000} className="input-field" value={profile.annualIncome} onChange={(e) => set("annualIncome", Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label" htmlFor="p-family">Family size</label>
            <input id="p-family" type="number" min={1} max={30} className="input-field" value={profile.familySize} onChange={(e) => set("familySize", Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label" htmlFor="p-land">Land (acres)</label>
            <input id="p-land" type="number" min={0} step={0.5} className="input-field" value={profile.landAcres} onChange={(e) => set("landAcres", Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label" htmlFor="p-house">House type</label>
            <select id="p-house" className="input-field" value={profile.houseType} onChange={(e) => set("houseType", e.target.value as Profile["houseType"])}>
              {PROFILE_OPTIONS.HOUSE_TYPES.map((h) => <option key={h}>{h}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Toggle label="Aadhaar" checked={profile.hasAadhaar} onChange={(v) => set("hasAadhaar", v)} />
          <Toggle label="Bank account" checked={profile.hasBankAccount} onChange={(v) => set("hasBankAccount", v)} />
          <Toggle label="Girl child" checked={profile.hasGirlChild} onChange={(v) => set("hasGirlChild", v)} />
          <Toggle label="Student" checked={profile.isStudent} onChange={(v) => set("isStudent", v)} />
          <Toggle label="Has LPG" checked={profile.hasExistingLpg} onChange={(v) => set("hasExistingLpg", v)} />
          <Toggle label="Has business" checked={profile.hasBusiness} onChange={(v) => set("hasBusiness", v)} />
        </div>

        {profile.hasGirlChild && (
          <div>
            <label className="field-label" htmlFor="p-girl-age">Girl child age</label>
            <input id="p-girl-age" type="number" min={0} max={30} className="input-field" value={profile.girlChildAge ?? ""} onChange={(e) => set("girlChildAge", e.target.value === "" ? null : Number(e.target.value))} />
          </div>
        )}
        {profile.isStudent && (
          <div>
            <label className="field-label" htmlFor="p-marks">Previous exam %</label>
            <input id="p-marks" type="number" min={0} max={100} className="input-field" value={profile.studentMarks ?? ""} onChange={(e) => set("studentMarks", e.target.value === "" ? null : Number(e.target.value))} />
          </div>
        )}

        <details open className="border-t border-hairline pt-4">
          <summary className="mono-label text-[11px] text-slate cursor-pointer select-none">
            Verification details · drives UNKNOWN checks
          </summary>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {(
              [
                ["landInOwnName", "Land in your name", "Is the land recorded in your name?"],
                ["incomeTaxPayer", "Pays income tax", "Does any family member pay income tax?"],
                ["govtEmployee", "Govt employee in family", "Is anyone in the family a government employee?"],
                ["pensioner", "Govt pensioner (₹10k+)", "Does anyone receive a government pension above ₹10,000/month?"],
                ["receivingPmkisan", "Receiving PM-KISAN", "Are you currently a PM-KISAN beneficiary?"],
                ["ekycCompleted", "PM-KISAN e-KYC done", "Has PM-KISAN e-KYC been completed?"],
                ["pmaygListed", "On PMAY-G / SECC list", "Is the household on the PMAY-G or SECC beneficiary list?"],
              ] as const
            ).map(([key, label, hint]) => (
              <div key={key} className={key === "landInOwnName" || key === "govtEmployee" ? "col-span-2" : ""}>
                <label className="field-label" htmlFor={`p-${key}`} title={hint}>{label}</label>
                <select
                  id={`p-${key}`}
                  className="input-field"
                  value={profile[key]}
                  onChange={(e) => set(key, e.target.value as Profile[typeof key])}
                >
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                  <option value="unknown">Not sure</option>
                </select>
              </div>
            ))}

            <div>
              <label className="field-label" htmlFor="p-ration">Ration card type</label>
              <select
                id="p-ration"
                className="input-field"
                value={profile.rationCardType}
                onChange={(e) => set("rationCardType", e.target.value as Profile["rationCardType"])}
              >
                <option value="unknown">Not sure</option>
                <option value="PHH">PHH</option>
                <option value="AAY">AAY</option>
                <option value="NFSA">NFSA</option>
                <option value="Other">Other</option>
                <option value="None">None</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="p-season">Crop season</label>
              <select
                id="p-season"
                className="input-field"
                value={profile.season}
                onChange={(e) => set("season", e.target.value as Profile["season"])}
              >
                <option value="unknown">Not sure</option>
                <option value="Kharif">Kharif</option>
                <option value="Rabi">Rabi</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="p-crop">Main crop</label>
              <select
                id="p-crop"
                className="input-field"
                value={profile.crop}
                onChange={(e) => set("crop", e.target.value as Profile["crop"])}
              >
                <option value="unknown">Not sure</option>
                <option value="Paddy">Paddy</option>
                <option value="Wheat">Wheat</option>
                <option value="Maize">Maize</option>
                <option value="Pulses">Pulses</option>
                <option value="Sugarcane">Sugarcane</option>
                <option value="none">No crop</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="p-district">District</label>
              <input
                id="p-district"
                className="input-field"
                placeholder="e.g. Patna"
                value={profile.district}
                onChange={(e) => set("district", e.target.value)}
              />
            </div>
            {profile.hasGirlChild && (
              <>
                <div>
                  <label className="field-label" htmlFor="p-daughter-class">Daughter class</label>
                  <input
                    id="p-daughter-class"
                    type="number"
                    min={1}
                    max={12}
                    placeholder="1–12"
                    className="input-field"
                    value={profile.daughterClass ?? ""}
                    onChange={(e) => set("daughterClass", e.target.value === "" ? null : Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="p-school-type">School type</label>
                  <select
                    id="p-school-type"
                    className="input-field"
                    value={profile.schoolType}
                    onChange={(e) => set("schoolType", e.target.value as Profile["schoolType"])}
                  >
                    <option value="unknown">Not sure</option>
                    <option value="government">Government</option>
                    <option value="aided">Aided</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </>
            )}
          </div>
        </details>
      </div>

      <button type="button" onClick={onRun} disabled={running} className="btn-primary w-full">
        {running ? "Agent running…" : "Run autonomous agent"}
      </button>
    </section>
  );
}
