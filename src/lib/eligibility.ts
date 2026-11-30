import type { Person, Scheme } from "./types";

export interface EligibilityInput {
  age?: number;
  occupation?: Person["occupation"];
  annualIncome?: number;
  landAcres?: number;
  gender?: Person["gender"];
}

export interface EligibilityResult {
  scheme: Scheme;
  eligible: boolean;
  reasons: string[];
}

/** Explains every rule, so the citizen sees why they qualify or not. */
export function checkScheme(s: Scheme, p: EligibilityInput): EligibilityResult {
  const r = s.rules;
  const reasons: string[] = [];
  let eligible = true;
  const need = (cond: boolean, yes: string, no: string) => {
    reasons.push(cond ? yes : no);
    if (!cond) eligible = false;
  };
  if (r.occupation) need(!!p.occupation && r.occupation.includes(p.occupation), `You are a ${p.occupation}`, `Only for: ${r.occupation.join(", ")}`);
  if (r.minAge !== undefined) need((p.age ?? 0) >= r.minAge, `Age ${p.age} is ${r.minAge} or more`, `Age must be ${r.minAge} or more`);
  if (r.maxAge !== undefined) need(p.age !== undefined && p.age <= r.maxAge, `Age ${p.age} is ${r.maxAge} or less`, `Age must be ${r.maxAge} or less`);
  if (r.maxIncome !== undefined)
    need(p.annualIncome !== undefined && p.annualIncome <= r.maxIncome, `Income is within ₹${r.maxIncome.toLocaleString("en-IN")}`, `Yearly income must be ₹${r.maxIncome.toLocaleString("en-IN")} or less`);
  if (r.maxLandAcres !== undefined) need((p.landAcres ?? 0) <= r.maxLandAcres, `Land ${p.landAcres ?? 0} acres is within ${r.maxLandAcres}`, `Land must be ${r.maxLandAcres} acres or less`);
  if (r.minLandAcres !== undefined) need((p.landAcres ?? 0) >= r.minLandAcres, `You own ${p.landAcres} acres`, `Need at least ${r.minLandAcres} acre of land`);
  if (r.gender) need(p.gender === r.gender, "Matches the gender rule", `Only for ${r.gender} applicants`);
  return { scheme: s, eligible, reasons };
}
