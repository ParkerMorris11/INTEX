'use strict';

/**
 * inquiryValidation.js — the conditional form rules every inquiry writer
 * shares (the public form, /api/inquiries, and staff intake in the CRM), so
 * the two can never drift apart.
 *
 *   - Organization is required for institutional types (funder, university,
 *     business); individuals (donor, volunteer_mentor, other) may leave it out.
 *   - A giving range is only accepted for donor and funder inquiries.
 *   - A university program is only accepted for university inquiries.
 */

const ORG_REQUIRED_TYPES = ['funder', 'university', 'business'];
const GIVING_ALLOWED_TYPES = ['donor', 'funder'];

/**
 * @param {object} f  { inquiryType, organization, givingRange, universityProgram }
 *   givingRange is the raw submitted value: any value counts, valid or not.
 * @returns {null | { error: string, query: string, message: string }}
 */
function conditionalRuleError({ inquiryType, organization, givingRange, universityProgram }) {
  if (ORG_REQUIRED_TYPES.includes(inquiryType) && !organization) {
    return {
      error: 'organization_required',
      query: 'organization',
      message: 'Organization is required for funder, university, and business inquiries.',
    };
  }
  if (givingRange && !GIVING_ALLOWED_TYPES.includes(inquiryType)) {
    return {
      error: 'giving_range_not_allowed',
      query: 'giving_range',
      message: 'Giving range is only accepted for donor or funder inquiries.',
    };
  }
  if (universityProgram && inquiryType !== 'university') {
    return {
      error: 'university_program_not_allowed',
      query: 'university_program',
      message: 'University program is only accepted for university inquiries.',
    };
  }
  return null;
}

/**
 * Staff intake: how the person agreed to be contacted. The staff member must
 * tick an attestation and say how consent was given; there is no default.
 */
const CONSENT_METHODS = {
  verbal_phone: 'Said yes on a phone call',
  in_writing: 'In writing (email, letter or message)',
  in_person: 'Said yes in person',
};

module.exports = { ORG_REQUIRED_TYPES, GIVING_ALLOWED_TYPES, conditionalRuleError, CONSENT_METHODS };
