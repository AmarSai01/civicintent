/** Extra facts used only for comparing: what each scheme is worth in a year and what you need. */
export const schemeFacts: Record<string, { yearly: number; needs: string; time: string }> = {
  "s-seed": { yearly: 6000, needs: "Citizen ID, land record, bank account", time: "20 days" },
  "s-pump": { yearly: 90000, needs: "Citizen ID, land record, pump quotation", time: "60 days" },
  "s-crop": { yearly: 25000, needs: "Citizen ID, land record, sowing details", time: "30 days" },
  "s-pension": { yearly: 18000, needs: "Citizen ID, age proof, bank account", time: "30 days" },
  "s-housing": { yearly: 50000, needs: "Citizen ID, house photos, repair estimate", time: "45 days" },
  "s-skill": { yearly: 6000, needs: "Citizen ID, education proof", time: "10 days" },
  "s-girl": { yearly: 10000, needs: "Citizen ID, school certificate", time: "25 days" },
  "s-health": { yearly: 500000, needs: "Citizen ID, list of family members", time: "15 days" },
};

/** The eligible scheme worth the most in a year, among the given ids. */
export function bestOf(ids: string[], eligible: (id: string) => boolean) {
  return ids.filter(eligible).sort((a, b) => schemeFacts[b].yearly - schemeFacts[a].yearly)[0];
}
