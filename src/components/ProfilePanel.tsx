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
    <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-paper/60 px-2.5 py-2 cursor-pointer">
      <span className="text-xs font-medium text-ink leading-tight">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#233A7E] cursor-pointer shrink-0"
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
    <section aria-label="Applicant profile" className="card p-4 sm:p-5 flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold tracking-wide uppercase text-indigo">1 · Profile</h2>
          <span className="chip bg-indigo-soft text-indigo border-[#d2dcf5]">Local only</span>
        </div>
        <p className="text-xs text-muted mt-1">Pick a demo citizen or edit any field. Agent reasons over these facts only.</p>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {DEMO_PROFILES.map((demo) => {
          const active = activeDemo === demo.id;
          return (
            <button
              key={demo.id}
              type="button"
              onClick={() => onSelectDemo(demo.id)}
              aria-pressed={active}
              className={`text-left rounded-xl border px-3 py-2.5 transition-all ${
                active
                  ? "border-indigo bg-indigo-soft/70 shadow-sm"
                  : "border-line bg-surface hover:border-[#c9c2b3] hover:bg-paper/50"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: demo.accent }} />
                <span className="text-sm font-bold text-ink">{demo.title}</span>
                {active && <span className="chip bg-indigo text-white ml-auto">Selected</span>}
              </div>
              <p className="text-[11px] text-muted mt-0.5 pl-4.5">{demo.subtitle}</p>
            </button>
          );
        })}
      </div>

      <div className="border-t border-line pt-3 space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2">
            <label className="label" htmlFor="p-name">Name</label>
            <input id="p-name" className="field" value={profile.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="p-age">Age</label>
            <input id="p-age" type="number" min={1} max={110} className="field" value={profile.age} onChange={(e) => set("age", Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="p-gender">Gender</label>
            <select id="p-gender" className="field" value={profile.gender} onChange={(e) => set("gender", e.target.value as Profile["gender"])}>
              {PROFILE_OPTIONS.GENDERS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-state">State</label>
            <select id="p-state" className="field" value={profile.state} onChange={(e) => set("state", e.target.value)}>
              {PROFILE_OPTIONS.STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-category">Category</label>
            <select id="p-category" className="field" value={profile.category} onChange={(e) => set("category", e.target.value as Profile["category"])}>
              {PROFILE_OPTIONS.CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="p-occupation">Occupation</label>
            <select id="p-occupation" className="field" value={profile.occupation} onChange={(e) => set("occupation", e.target.value as Profile["occupation"])}>
              {PROFILE_OPTIONS.OCCUPATIONS.map((o) => (
                <option key={o} value={o}>{o.replace(/-/g, " ")}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-income">Annual income (₹)</label>
            <input id="p-income" type="number" min={0} step={10000} className="field" value={profile.annualIncome} onChange={(e) => set("annualIncome", Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="p-family">Family size</label>
            <input id="p-family" type="number" min={1} max={30} className="field" value={profile.familySize} onChange={(e) => set("familySize", Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="p-land">Land (acres)</label>
            <input id="p-land" type="number" min={0} step={0.5} className="field" value={profile.landAcres} onChange={(e) => set("landAcres", Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="p-house">House type</label>
            <select id="p-house" className="field" value={profile.houseType} onChange={(e) => set("houseType", e.target.value as Profile["houseType"])}>
              {PROFILE_OPTIONS.HOUSE_TYPES.map((h) => <option key={h}>{h}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Toggle label="Aadhaar" checked={profile.hasAadhaar} onChange={(v) => set("hasAadhaar", v)} />
          <Toggle label="Bank account" checked={profile.hasBankAccount} onChange={(v) => set("hasBankAccount", v)} />
          <Toggle label="Girl child" checked={profile.hasGirlChild} onChange={(v) => set("hasGirlChild", v)} />
          <Toggle label="Student" checked={profile.isStudent} onChange={(v) => set("isStudent", v)} />
          <Toggle label="Has LPG" checked={profile.hasExistingLpg} onChange={(v) => set("hasExistingLpg", v)} />
          <Toggle label="Has business" checked={profile.hasBusiness} onChange={(v) => set("hasBusiness", v)} />
        </div>

        {profile.hasGirlChild && (
          <div>
            <label className="label" htmlFor="p-girl-age">Girl child age</label>
            <input id="p-girl-age" type="number" min={0} max={30} className="field" value={profile.girlChildAge ?? ""} onChange={(e) => set("girlChildAge", e.target.value === "" ? null : Number(e.target.value))} />
          </div>
        )}
        {profile.isStudent && (
          <div>
            <label className="label" htmlFor="p-marks">Previous exam %</label>
            <input id="p-marks" type="number" min={0} max={100} className="field" value={profile.studentMarks ?? ""} onChange={(e) => set("studentMarks", e.target.value === "" ? null : Number(e.target.value))} />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onRun}
        disabled={running}
        className="btn-primary w-full py-3 text-sm"
      >
        {running ? (
          <>
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            Agent working…
          </>
        ) : (
          <>
            <span aria-hidden>▶</span> Run autonomous agent
          </>
        )}
      </button>
    </section>
  );
}
