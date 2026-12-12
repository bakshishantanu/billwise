/**
 * What is typed into the approval form, as text.
 * @typedef {object} ApprovalFields
 * @property {string} soNumber
 * @property {string | null} soLine null until a line is chosen
 * @property {string} substitutePart
 * @property {string} approvedBy
 * @property {string} approvedOn ISO day
 * @property {string} sourceNote
 */

/** @typedef {Partial<Record<keyof ApprovalFields, string>>} FieldProblems what is wrong, under the field it is about */

/** What to ask for when a field is empty; the note may be. */
const ASKS = {
  soNumber: 'Which sales order?',
  soLine: 'Choose a line.',
  substitutePart: 'Which part came instead?',
  approvedBy: 'Who at the customer agreed?',
  approvedOn: 'On which day?',
};

/**
 * A form with what a link already knows: `?order=SO-5011&line=1&part=UPS-1K5`.
 * @param {URLSearchParams} link
 * @returns {ApprovalFields}
 */
export const newApproval = (link) => ({
  soNumber: link.get('order') ?? '',
  soLine: link.get('line'),
  substitutePart: link.get('part') ?? '',
  approvedBy: '',
  approvedOn: '',
  sourceNote: '',
});

/** An order number as Billwise writes it. @param {string} typed */
export const orderNumber = (typed) => typed.trim().toUpperCase();

/**
 * The lines an approval can be for: on a cancelled one nothing can be billed.
 * @param {import('../../shared/queries.js').OrderView['lines']} lines
 */
export const lineChoices = (lines) =>
  lines
    .filter(({ status }) => status !== 'CANCELLED' && status !== 'CANCELLED_BUT_SHIPPED')
    .map(({ soLine, part, description }) => ({ value: String(soLine), label: `${soLine}, ${part}, ${description}` }));

/** @param {ApprovalFields} fields @returns {FieldProblems} */
export const emptyFields = (fields) => Object.fromEntries(Object.entries(ASKS).filter(([field]) => !fields[field]?.trim()));

/** The body of `POST /api/substitutions`. @param {ApprovalFields} fields */
export const toRequest = (fields) => ({ ...fields, soNumber: orderNumber(fields.soNumber), soLine: Number(fields.soLine) });

/**
 * The server's objections to single fields: none when it failed for another reason.
 * @param {import('../../shared/api.js').ApiError} error
 * @returns {FieldProblems}
 */
export const refusedFields = ({ details }) =>
  Object.fromEntries(
    details.flatMap(({ path = '', message }) => {
      const field = path.replace('body.', '');
      return field in ASKS || field === 'sourceNote' ? [[field, message]] : [];
    }),
  );
