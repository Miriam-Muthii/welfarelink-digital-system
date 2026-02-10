import { registerMember } from "./registration/registerMember.js";
import { checkMemberExistsAndPin } from "./existingMember/checkMemberandPin.js";
import { checkMatchingPin } from "./existingMember/confirmPin.js";
import { checkSelfContributionInfo } from "./contribution/self/checkSelfContribution.js";
import { processSelfContribution } from "./contribution/self/processSelfContribution.js";
import { otherContributionInfo } from "./contribution/other/otherContributionCheck.js";
import { processOtherContribution } from "./contribution/other/processOtherContribution.js";
/**
 * Backend hooks that the USSD engine will call
 */
export const backendHooks = {

    //Register members
    registerMember: async (payload, session) => {
      return await registerMember(payload, session);
    },
    checkMemberExistsAndPin: async (payload, session) => {
      return await checkMemberExistsAndPin (payload, session);
    },
    checkMatchingPin: async (payload, session) => {
      return await checkMatchingPin (payload, session);
    },
    checkSelfContributionInfo: async(payload, session) => {
      return await checkSelfContributionInfo(payload, session);
    },
    processSelfContribution: async(payload, session) => {
      return await processSelfContribution(payload, session);
    },
    otherContributionInfo: async(payload, session) => {
      return await otherContributionInfo(payload, session);
    },
    processOtherContribution: async(payload, session) => {
      return await processOtherContribution (payload, session);
    }
    
  


  // other backend actions here
  
};