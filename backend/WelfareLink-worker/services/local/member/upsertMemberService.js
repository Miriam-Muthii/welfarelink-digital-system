import { workerPool } from "../../../../db/pools.js";

/**
 * Service: Insert or update member in local DB
 */
export async function upsertMemberService(member) {
  const {
    member_code,
    full_name,
    phone,
    national_id,
    dob,
    gender,
    status
  } = member;

  const query = `
    INSERT INTO members (
      member_code,
      full_name,
      phone,
      national_id,
      dob,
      gender,
      status,
      created_at,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
    ON CONFLICT (member_code)
    DO UPDATE SET
      full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone,
      national_id = EXCLUDED.national_id,
      dob = EXCLUDED.dob,
      gender = EXCLUDED.gender,
      status = EXCLUDED.status,
      updated_at = NOW()
    WHERE
      (members.full_name, members.phone, members.national_id, members.dob, members.gender, members.status) IS DISTINCT FROM
      (EXCLUDED.full_name, EXCLUDED.phone, EXCLUDED.national_id, EXCLUDED.dob, EXCLUDED.gender, EXCLUDED.status);
  `;

  try {
    // Optional: log which member is being synced
    console.log(`Synchronizing member: ${member_code}`);

    const result = await workerPool.query(query, [
      member_code,
      full_name,
      phone,
      national_id,
      dob,
      gender,
      status || 'ACTIVE'
    ]);

    return { success: true, rows: result.rowCount };

  } catch (error) {
    // Detailed logging for debugging
    console.error(`Database Error in insertMemberLocalService:`, {
      message: error.message,
      code: error.code,
      detail: error.detail,
      member_code
    });

    // Rethrow for the job processor to handle retry
    throw new Error(`Failed to insert/update member ${member_code}: ${error.message}`);
  }
}
