import { workerPool } from "../../../../../db/pools.js";

/**
 * Service: Insert or update member dependent in local DB
 * Source of truth: dependent_code (ERP)
 * member_id must be passed from job processor
 */
export async function upsertDependentService(dependent) {
  const {
    dependent_code,
    member_id,    
    member_code, 
    full_name,
    relationship,
    dob,
    national_id,
    gender,
    is_active,
    updated_via,
    created_at
  } = dependent;

  if (!member_id) {
    throw new Error(
      `Cannot upsert dependent ${dependent_code || "NEW"} without member_id`
    );
  }

  const query = `
    INSERT INTO member_dependents (
      dependent_code,
      member_id,
      member_code,
      full_name,
      relationship,
      dob,
      national_id,
      gender,
      is_active,
      updated_via,
      created_at,
      updated_at
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, $11, NOW())
    
    ON CONFLICT (dependent_code)
    DO UPDATE SET
      member_id    = EXCLUDED.member_id,
      member_code  = EXCLUDED.member_code,
      full_name    = EXCLUDED.full_name,
      relationship = EXCLUDED.relationship,
      dob          = EXCLUDED.dob,
      national_id  = EXCLUDED.national_id,
      gender       = EXCLUDED.gender,
      is_active    = EXCLUDED.is_active,
      updated_via  = EXCLUDED.updated_via,
      updated_at   = NOW()
    
    WHERE (
      member_dependents.member_id,
      member_dependents.member_code,
      member_dependents.full_name,
      member_dependents.relationship,
      member_dependents.dob,
      member_dependents.national_id,
      member_dependents.gender,
      member_dependents.is_active,
      member_dependents.updated_via
    ) IS DISTINCT FROM (
      EXCLUDED.member_id,
      EXCLUDED.member_code,
      EXCLUDED.full_name,
      EXCLUDED.relationship,
      EXCLUDED.dob,
      EXCLUDED.national_id,
      EXCLUDED.gender,
      EXCLUDED.is_active,
      EXCLUDED.updated_via
    );
  `;

  try {
    console.log(`Synchronizing dependent: ${dependent_code} for member_id: ${member_id}`);

    const result = await workerPool.query(query, [
      dependent_code,
      member_id,
      member_code,
      full_name,
      relationship,
      dob || null,
      national_id || null,
      gender || null,
      is_active ?? true,
      updated_via || "ERP",
      created_at || null
    ]);

    return { success: true, rows: result.rowCount };

  } catch (error) {
    console.error(`Database Error in upsertDependentService:`, {
      message: error.message,
      code: error.code,
      detail: error.detail,
      dependent_code,
      member_id
    });

    throw new Error(`Failed to insert/update dependent ${dependent_code}: ${error.message}`);
  }
}
