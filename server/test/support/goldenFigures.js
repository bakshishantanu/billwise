/** Design §9, "Billwise billable" and the held amounts, in paise. */
export const GOLDEN_FIGURES = {
  'SO-5001': { billable: 0, held: { HELD_CUSTOMER_POLICY: 114_000_000 } },
  'SO-5002': { billable: 24_300_000, held: {} },
  'SO-5003': { billable: 16_660_400, held: {} },
  'SO-5004': { billable: 9_960_000, held: { CANCELLED_BUT_SHIPPED: 2_260_000 } },
  'SO-5005': { billable: 27_000_000, held: {} },
  'SO-5006': { billable: 54_090_000, held: {} },
  'SO-5007': { billable: 27_780_200, held: {} },
  'SO-5008': { billable: 14_390_000, held: {} },
  'SO-5009': { billable: 0, held: {} },
  'SO-5010': { billable: 0, held: {} },
  'SO-5011': { billable: 0, held: { SUBSTITUTION_UNAPPROVED: 3_120_000 } },
};
