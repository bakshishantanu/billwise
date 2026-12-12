/** The seeded users anyone may try Billwise with. They share one password. */

export const DEMO_PASSWORD = 'Billwise@2026';

/** @type {Array<{ name: string, email: string, role: import('../../shared/labels.js').Role }>} */
export const DEMO_ACCOUNTS = [
  { name: 'Neha Kulkarni', email: 'neha@meridianlab.example', role: 'billing' },
  { name: 'Vikram Rao', email: 'vikram@meridianlab.example', role: 'owner' },
  { name: 'Farhan Shaikh', email: 'farhan@meridianlab.example', role: 'purchasing' },
  { name: 'Rohan Desai', email: 'rohan@meridianlab.example', role: 'sales_rep' },
  { name: 'Kavya Iyer', email: 'kavya@meridianlab.example', role: 'sales_rep' },
  { name: 'Sana Qureshi', email: 'sana@meridianlab.example', role: 'sales_rep' },
];
