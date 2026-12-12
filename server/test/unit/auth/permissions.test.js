import { describe, expect, it } from 'vitest';
import { can } from '../../../src/modules/auth/domain/permissions.js';

/** The permission matrix (PRD §3.2), written out by hand: role → what it may do. */
const ALLOWED = {
  owner: [
    'orders:read',
    'dashboard:read',
    'shipments:import',
    'exceptions:manage',
    'substitutions:manage',
    'invoice:create',
    'invoice:read',
    'customers:manage',
    'spreadsheet-check:read',
    'audit:read',
  ],
  billing: [
    'orders:read',
    'dashboard:read',
    'shipments:import',
    'exceptions:manage',
    'substitutions:manage',
    'invoice:create',
    'invoice:read',
    'customers:manage',
    'spreadsheet-check:read',
    'audit:read',
  ],
  purchasing: ['orders:read', 'dashboard:read', 'shipments:import', 'exceptions:manage', 'substitutions:manage'],
  sales_rep: ['orders:read'],
};

const cases = Object.entries(ALLOWED).flatMap(([role, allowed]) =>
  ALLOWED.owner.map((permission) => ({ role, permission, expected: allowed.includes(permission) })),
);

describe('role permissions', () => {
  it.each(cases)('$role, $permission: $expected', ({ role, permission, expected }) => {
    expect(can(role, permission)).toBe(expected);
  });
});
