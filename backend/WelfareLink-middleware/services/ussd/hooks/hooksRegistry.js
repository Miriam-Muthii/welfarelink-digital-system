import { payloadBuilders } from "./utils/payloadBuilders/payloadBuilders.js";

export const backendRegistry = {
    registerMember: {
        handler: "registerMember",
        payloadBuilders: ["buildRegistrationPayload"],
        critical: true
    },
  
    checkMemberExistsAndPin: {
        handler: "checkMemberExistsAndPin",
        payloadBuilders: [],
        critical: true
    },

    checkMatchingPin: {
        handler: "checkMatchingPin",
        payloadBuilders: [],
        critical: true
    },

    checkSelfContributionInfo: {
        handler: "checkSelfContributionInfo",
        payloadBuilders: [],
        critical: true
    },

    processSelfContribution: {
        handler: "processSelfContribution",
        payloadBuilders: [],
        critical: true
    },

    otherContributionInfo: {
        handler: "otherContributionInfo",
        payloadBuilders: [],
        critical: true
    },
    processOtherContribution: {
        handler: "processOtherContribution",
        payloadBuilders: [],
        critical: true
    }

  };
  