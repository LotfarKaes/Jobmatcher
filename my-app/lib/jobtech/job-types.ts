/**
 * Job-ad categories from the JobTech taxonomy.
 * Hours use `worktime-extent`. Employment form uses `employment-type`.
 */

export const JOB_TYPES = [
  { id: "full-time", name: "Full-time", field: "worktime-extent", code: "6YE1_gAC_R2G" },
  { id: "part-time", name: "Part-time", field: "worktime-extent", code: "947z_JGS_Uk2" },
  { id: "regular", name: "Regular employment", field: "employment-type", code: "PFZr_Syz_cUq" },
  { id: "summer", name: "Summer job", field: "employment-type", code: "Jh8f_q9J_pbJ" },
  { id: "fixed-term", name: "Fixed-term", field: "employment-type", code: "sTu5_NBQ_udq" },
  { id: "substitute", name: "Substitute", field: "employment-type", code: "gro4_cWF_6D7" },
  { id: "on-call", name: "On-call", field: "employment-type", code: "1paU_aCR_nGn" },
] as const;

export type JobTypeId = (typeof JOB_TYPES)[number]["id"];

export function jobTypeById(id: string | null | undefined) {
  if (!id) return null;
  return JOB_TYPES.find((type) => type.id === id) ?? null;
}
