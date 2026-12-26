import { DEMO_PROFILES } from "@/lib/demo";
import { PROFILE_OPTIONS } from "@/lib/rules";
import { SCHEMES } from "@/lib/schemes";

export async function GET() {
  return Response.json({
    schemeCount: SCHEMES.length,
    schemes: SCHEMES.map((s) => ({
      id: s.id,
      shortName: s.shortName,
      name: s.name,
      domain: s.domain,
      benefit: s.benefit,
      officialUrl: s.officialUrl,
      rules: s.rules.length,
    })),
    demoProfiles: DEMO_PROFILES,
    options: PROFILE_OPTIONS,
  });
}
