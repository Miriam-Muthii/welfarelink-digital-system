import { workerPool } from "../../../../../db/pools.js";

export async function upsertNextOfKinService(nok) {
  const {
    kin_code,
    member_id,
    member_code,
    full_name,
    phone,
    national_id,
    updated_via = "ERP"
  } = nok;

  // Hard validation (service boundary)
  if (!kin_code) {
    throw new Error("kin_code is required");
  }

  if (!member_id) {
    throw new Error("member_id is required and must be resolved before service call");
  }

  if (!member_code) {
    throw new Error("member_code is required");
  }

  // Optional but STRONGLY recommended safety check
  const memberCheck = await workerPool.query(
    `SELECT 1 FROM members WHERE id = $1 AND member_code = $2`,
    [member_id, member_code]
  );

  if (!memberCheck.rowCount) {
    throw new Error(
      `member_id (${member_id}) does not match member_code (${member_code})`
    );
  }

  const query = `
    INSERT INTO member_next_of_kin (
      kin_code,
      member_id,
      member_code,
      full_name,
      phone,
      national_id,
      updated_via,
      created_at,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
    ON CONFLICT (kin_code)
    DO UPDATE SET
      member_id   = EXCLUDED.member_id,
      member_code = EXCLUDED.member_code,
      full_name   = EXCLUDED.full_name,
      phone       = EXCLUDED.phone,
      national_id = EXCLUDED.national_id,
      updated_via = EXCLUDED.updated_via,
      updated_at  = NOW()
    WHERE
      (member_next_of_kin.member_id,
       member_next_of_kin.member_code,
       member_next_of_kin.full_name,
       member_next_of_kin.phone,
       member_next_of_kin.national_id,
       member_next_of_kin.updated_via)
      IS DISTINCT FROM
      (EXCLUDED.member_id,
       EXCLUDED.member_code,
       EXCLUDED.full_name,
       EXCLUDED.phone,
       EXCLUDED.national_id,
       EXCLUDED.updated_via);
  `;

  try {
    console.log(`Synchronizing Next of Kin: ${kin_code}`);

    const result = await workerPool.query(query, [
      kin_code,
      member_id,
      member_code,
      full_name,
      phone,
      national_id,
      updated_via
    ]);

    return { success: true, rows: result.rowCount };

  } catch (error) {
    console.error(`Database Error in upsertNextOfKinService:`, {
      message: error.message,
      code: error.code,
      detail: error.detail,
      kin_code,
      member_id,
      member_code
    });

    throw new Error(
      `Failed to insert/update Next of Kin ${kin_code}: ${error.message}`
    );
  }
}
