import assert from "node:assert/strict";

const BASE = process.env.BASE_URL || "http://localhost:3000";

async function getJson(path) {
  const res = await fetch(`${BASE}${path}`);
  assert.equal(res.status, 200, `GET ${path} failed`);
  return res.json();
}

async function runProfile(profile) {
  const res = await fetch(`${BASE}/api/agent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile }),
  });
  assert.equal(res.status, 200);
  const text = await res.text();
  const lines = text.trim().split("\n").map((l) => JSON.parse(l));
  const done = lines.find((l) => l.done);
  assert.ok(done?.result, "missing final result");
  assert.ok(!done.error, done.error);
  assert.ok(lines.some((l) => l.event?.type === "tool_start"), "no streamed trace");
  return done.result;
}

const health = await getJson("/api/health");
assert.equal(health.status, "ok");
assert.equal(health.schemesIndexed, 18);

const catalogue = await getJson("/api/schemes");
const { demoProfiles } = catalogue;
assert.equal(demoProfiles.length, 3);
const deadDomains = ["standupindia.in", "pmayg.nic.in", "pmuyojana.gov.in", "npscra.nsdl.co.in", "pmjay.gov.in"];
for (const s of catalogue.schemes) {
  assert.ok(
    !deadDomains.some((d) => s.officialUrl.includes(d)),
    `${s.id}: obsolete official portal ${s.officialUrl}`
  );
}
console.log(`PASS catalogue links: ${catalogue.schemes.length} schemes, no obsolete portals`);

const expected = {
  ramesh: ["pm-kisan", "pmay-g", "kcc", "pmjay", "eshram", "pmfby", "visvas", "bihar-balika-cycle", "bihar-balika-poshak", "bihar-kanya-utthan"],
  sunita: ["pm-svanidhi", "ujjwala", "sukanya", "standup-india", "pmjay", "eshram"],
  aarav: ["nsp-postmatric", "atal-pension"],
};

for (const demo of demoProfiles) {
  const result = await runProfile(demo.profile);
  const matches = new Map(result.matches.map((m) => [m.schemeId, m]));

  for (const id of expected[demo.id]) {
    const m = matches.get(id);
    assert.ok(m, `${demo.id}: expected ${id} to be evaluated`);
    assert.notEqual(m.status, "not-eligible", `${demo.id}: expected ${id} to be non-ineligible`);
  }

  if (demo.id === "ramesh") {
    const vas = matches.get("bihar-vas-sthal");
    assert.ok(vas, "ramesh: bihar-vas-sthal not evaluated");
    assert.equal(vas.status, "not-eligible", "ramesh: Vas Sthal must reject land-owning household");
    assert.ok(vas.checks.some((c) => c.ruleId === "vas-sthal-landless" && c.status === "fail"));
    assert.ok(matches.get("pm-kisan").missingInfo.length > 0, "ramesh: PM-KISAN should expose open verification questions");
    assert.ok(result.questions.length > 0, "ramesh: expected follow-up questions");
  }

  assert.ok(result.toolsUsed.includes("search_schemes"));
  assert.ok(result.toolsUsed.includes("evaluate_eligibility"));
  assert.ok(result.toolsUsed.includes("verify_sources"));
  assert.ok(result.citations.length > 0);
  assert.ok(result.summary.length > 20);
  assert.ok(result.nextSteps.length >= 2);
  for (const m of result.matches) {
    for (const c of m.checks) {
      assert.ok(c.ruleId, "rule check missing ruleId");
      assert.ok(c.sourceUrl, "rule check missing sourceUrl");
      assert.ok(c.verifiedOn, "rule check missing verifiedOn");
    }
  }
  console.log(
    `PASS ${demo.id}: ${result.matches.filter((m) => m.status !== "not-eligible").length} matches, ${result.toolsUsed.length} tools, ${result.elapsedMs}ms [${result.provider}]`
  );
}

const ramesh = demoProfiles.find((d) => d.id === "ramesh").profile;

// PM-KISAN must not use the repealed 2-hectare ceiling: a larger landholding stays non-ineligible.
const largeLand = await runProfile({ ...ramesh, landAcres: 8 });
const pmKisanLarge = largeLand.matches.find((m) => m.schemeId === "pm-kisan");
assert.ok(pmKisanLarge, "large-land: PM-KISAN not evaluated");
assert.notEqual(pmKisanLarge.status, "not-eligible", "PM-KISAN must not exclude >2 ha landholdings");
console.log(`PASS pm-kisan land-ceiling removed: 8 acres -> ${pmKisanLarge.status}`);

// PM-KISAN exclusion: confirmed income-tax payer must fail.
const taxPayer = await runProfile({ ...ramesh, incomeTaxPayer: "yes" });
const pmKisanTax = taxPayer.matches.find((m) => m.schemeId === "pm-kisan");
assert.ok(pmKisanTax, "tax-payer: PM-KISAN not evaluated");
assert.equal(pmKisanTax.status, "not-eligible", "PM-KISAN must exclude income-tax payers");
assert.ok(pmKisanTax.checks.some((c) => c.ruleId === "pmkisan-not-income-tax" && c.status === "fail"));
console.log("PASS pm-kisan exclusion: income-tax payer -> not-eligible");
