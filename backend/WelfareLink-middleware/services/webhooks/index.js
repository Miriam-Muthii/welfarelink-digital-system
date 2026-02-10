import { createAgent } from "./hooks/agents/createAgent.js";
import { createMember } from "./hooks/members/createMember.js";
import { createClaim } from "./hooks/claims/createClaim.js";
import { createDependent } from "./hooks/members/dependents/createDependent.js";
import { createNextOfKin } from "./hooks/members/Kin/nextOfKin.js";
import { addMemberCoverage } from "./hooks/members/memberCoverage/addMemberCoverage.js";


export const webhookActions = {
    createAgent: createAgent,
    createMember: createMember,
    createDependent: createDependent,
    createNextOfKin: createNextOfKin,
    createClaim: createClaim,
    addMemberCoverage: addMemberCoverage

    //more later
};
