import { workerPool } from "../../../../db/pools.js";

export async function upsertAgentService(agent) {
    const { agent_code, agent_name, national_id, phone, status } = agent;

    const query = `
                INSERT INTO agents (
                    agent_code, 
                    agent_name, 
                    national_id, 
                    phone, 
                    status, 
                    created_at, 
                    updated_at
                )
                VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
                ON CONFLICT (agent_code) 
                DO UPDATE SET
                    agent_name = EXCLUDED.agent_name,
                    national_id = EXCLUDED.national_id,
                    phone = EXCLUDED.phone,
                    status = EXCLUDED.status,
                    updated_at = NOW()
                WHERE 
                    (agents.agent_name, agents.national_id, agents.phone, agents.status) IS DISTINCT FROM 
                    (EXCLUDED.agent_name, EXCLUDED.national_id, EXCLUDED.phone, EXCLUDED.status);
                 `;

    try {
        // Log the attempt (optional, useful for debugging)
        console.log(`Synchronizing agent: ${agent_code}`);

        const result = await workerPool.query(query, [
            agent_code,
            agent_name,
            national_id,
            phone,
            status
        ]);

        return { success: true, rows: result.rowCount };

    } catch (error) {
        // Detailed error logging
        console.error(`Database Error in insertAgentLocalService:`, {
            message: error.message,
            code: error.code, // Useful for PostgreSQL specific errors (e.g., '23505' for unique violation)
            detail: error.detail,
            agent_code
        });

        // Rethrow the error so the calling function knows the sync failed
        throw new Error(`Failed to insert/update agent ${agent_code}: ${error.message}`);
    }
}