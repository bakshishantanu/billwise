/**
 * One order that differs, one that agrees.
 * @type {import('../shared/queries.js').SpreadsheetCheckView}
 */
export const spreadsheetCheck = {
  asOf: '2026-12-10',
  sheetPaise: 50_000_000,
  billwisePaise: 43_100_000,
  overBillingPaise: 16_500_000,
  missedRevenuePaise: 9_100_000,
  unexplainedPaise: 500_000,
  netPaise: -6_900_000,
  liveBillablePaise: 12_300_000,
  orders: [
    {
      soNumber: 'SO-5002',
      customer: { code: 'SAHYADRI', name: 'Sahyadri General Hospital' },
      sheetPaise: 40_800_000,
      billwisePaise: 24_300_000,
      differencePaise: -16_500_000,
      note: 'All 24 monitors in per Aravali files',
      causes: [
        {
          kind: 'OVER_BILLING',
          code: 'DUPLICATE_COUNTED',
          soLine: 1,
          qty: 12,
          amountPaise: 16_500_000,
          explanation: 'The sheet counted 12 resent units again.',
        },
      ],
      unexplainedPaise: 0,
    },
    {
      soNumber: 'SO-5003',
      customer: { code: 'KONKAN', name: 'Konkan Agricultural University' },
      sheetPaise: 7_000_000,
      billwisePaise: 16_600_000,
      differencePaise: 9_600_000,
      note: '',
      causes: [
        {
          kind: 'MISSED_REVENUE',
          code: 'SUBSTITUTE_MISSED',
          soLine: 1,
          qty: 5,
          amountPaise: 9_100_000,
          explanation: 'The sheet left out 5 units of an approved substitute.',
        },
      ],
      unexplainedPaise: 500_000,
    },
    {
      soNumber: 'SO-5006',
      customer: { code: 'BHIMA', name: 'Bhima Water Testing Authority' },
      sheetPaise: 2_200_000,
      billwisePaise: 2_200_000,
      differencePaise: 0,
      note: '18 of 30 Chromebooks',
      causes: [],
      unexplainedPaise: 0,
    },
  ],
};
