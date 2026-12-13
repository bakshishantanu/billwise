import { Building2, FileText, FileUp, History, LayoutDashboard, ListChecks, Replace, Scale, TriangleAlert } from 'lucide-react';
import { matchPath } from 'react-router';
import { AuditPage } from '../features/audit/AuditPage.jsx';
import { CustomerPage } from '../features/customers/CustomerPage.jsx';
import { CustomersPage } from '../features/customers/CustomersPage.jsx';
import { DashboardPage } from '../features/dashboard/DashboardPage.jsx';
import { ExceptionsPage } from '../features/exceptions/ExceptionsPage.jsx';
import { ImportsPage } from '../features/imports/ImportsPage.jsx';
import { InvoicePage } from '../features/invoices/InvoicePage.jsx';
import { InvoicesPage } from '../features/invoices/InvoicesPage.jsx';
import { MyOrdersPage } from '../features/my-orders/MyOrdersPage.jsx';
import { OrderPage } from '../features/orders/OrderPage.jsx';
import { SpreadsheetCheckPage } from '../features/spreadsheet-check/SpreadsheetCheckPage.jsx';
import { SubstitutionsPage } from '../features/substitutions/SubstitutionsPage.jsx';

/** @typedef {import('../shared/labels.js').Role} Role */

/**
 * A page for signed-in users. The router, the guard and the menu all read this
 * list, so a new page is one entry here.
 * @typedef {object} Page
 * @property {string} path
 * @property {string} label
 * @property {Role[]} roles who may open it; the server is the real guard
 * @property {import('react').ComponentType} Component
 * @property {import('lucide-react').LucideIcon} [icon] its icon in the menu; a page without one is not in the menu
 */

/** @type {Page[]} in menu order */
export const PAGES = [
  {
    path: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['owner', 'billing', 'purchasing'],
    Component: DashboardPage,
  },
  { path: '/my-orders', label: 'My orders', icon: ListChecks, roles: ['sales_rep'], Component: MyOrdersPage },
  {
    path: '/orders/:so',
    label: 'Sales order',
    roles: ['owner', 'billing', 'purchasing', 'sales_rep'],
    Component: OrderPage,
  },
  {
    path: '/imports',
    label: 'Imports',
    icon: FileUp,
    roles: ['owner', 'billing', 'purchasing'],
    Component: ImportsPage,
  },
  {
    path: '/substitutions',
    label: 'Substitute approvals',
    icon: Replace,
    roles: ['owner', 'billing', 'purchasing'],
    Component: SubstitutionsPage,
  },
  {
    path: '/exceptions',
    label: 'Exceptions',
    icon: TriangleAlert,
    roles: ['owner', 'billing', 'purchasing'],
    Component: ExceptionsPage,
  },
  { path: '/invoices', label: 'Invoices', icon: FileText, roles: ['owner', 'billing'], Component: InvoicesPage },
  { path: '/invoices/:number', label: 'Invoice', roles: ['owner', 'billing'], Component: InvoicePage },
  { path: '/customers', label: 'Customers', icon: Building2, roles: ['owner', 'billing'], Component: CustomersPage },
  { path: '/customers/:code', label: 'Customer', roles: ['owner', 'billing'], Component: CustomerPage },
  {
    path: '/spreadsheet-check',
    label: 'Spreadsheet check',
    icon: Scale,
    roles: ['owner', 'billing'],
    Component: SpreadsheetCheckPage,
  },
  { path: '/audit', label: 'Audit log', icon: History, roles: ['owner', 'billing'], Component: AuditPage },
];

/**
 * The menu of a role.
 * @param {Role} role
 */
export const menuFor = (role) => PAGES.filter((page) => page.icon && page.roles.includes(role));

/**
 * The menu page an address belongs to: a list keeps its items. Every address is
 * inside `/`, so that one must match whole.
 * @param {Role} role
 * @param {string} pathname
 */
export const menuPageOf = (role, pathname) =>
  menuFor(role).find(({ path }) => matchPath({ path, end: path === '/' }, pathname));

/**
 * The page a role lands on after signing in: the first one in its menu.
 * @param {Role} role
 */
export const startPath = (role) => menuFor(role)[0].path;

/**
 * @param {Role} role
 * @param {string} pathname
 */
export const canOpen = (role, pathname) =>
  PAGES.some((page) => page.roles.includes(role) && matchPath(page.path, pathname) !== null);
