import assert from "node:assert/strict";

const BASE = process.env.BASE_URL || "http://localhost:3000";

const health = await (await fetch(`${BASE}/api/health`)).json();
assert.equal(health.status, "ok");
assert.equal(health.schemesIndexed, 12);

const { demoProfiles } = await (await fetch(`${BASE}/api/schemes`)).json();
assert.equal(demoProfiles.length, 3);

const expected = {
  ramesh: ["pm-kisan", "pmay-g", "kcc"],
  sunita: ["pm-svanidhi", "ujjwala", "sukanya", "standup-india"],
  aarav: ["nsp-postmatric", "atal-pension"],
};

for (const demo of demoProfiles) {
  const res = await fetch(`${BASE}/api/agent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile: demo.profile }),
  });
  assert.equal(res.status, 200);
  const text = await res.text();
  const lines = text.trim().split("\n").map((l) => JSON.parse(l));
  const done = lines.find((l) => l.done);
  assert.ok(done?.result, `${demo.id}: missing final result`);
  assert.ok(!done.error, `${demo.id}: ${done.error}`);

  const result = done.result;
  const eligible = new Set(
    result.matches.filter((m) => m.status !== "not-eligible").map((m) => m.schemeId)
  );
  for (const id of expected[demo.id]) {
    assert.ok(eligible.has(id), `${demo.id}: expected match ${id}`);
  }
  assert.ok(result.toolsUsed.includes("search_schemes"), `${demo.id}: no discovery tool`);
  assert.ok(result.toolsUsed.includes("evaluate_eligibility"), `${demo.id}: no rule engine tool`);
  assert.ok(result.toolsUsed.includes("verify_sources"), `${demo.id}: no citation tool`);
  assert.ok(result.citations.length > 0, `${demo.id}: missing citations`);
  assert.ok(result.summary.length > 20, `${demo.id}: empty summary`);
  assert.ok(result.nextSteps.length >= 2, `${demo.id}: missing next steps`);
  assert.ok(lines.some((l) => l.event?.type === "tool_start"), `${demo.id}: no streamed trace`);
  console.log(
    `PASS ${demo.id}: ${eligible.size} matches, ${result.toolsUsed.length} tools, ${result.elapsedMs}ms [${result.provider}]`
  );
}
