import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { auditRoutes } from './modules/audit/adapters/auditRoutes.js';
import { createMongoAuditEvents } from './modules/audit/adapters/mongoAuditEvents.js';
import { createListAuditEvents } from './modules/audit/application/listAuditEvents.js';
import { createRecordAuditEvent } from './modules/audit/application/recordAuditEvent.js';
import { loginRoutes, meRoutes } from './modules/auth/adapters/authRoutes.js';
import { passwordMatches } from './modules/auth/adapters/bcryptPasswords.js';
import { createJwtTokens } from './modules/auth/adapters/jwtTokens.js';
import { createMongoUsers } from './modules/auth/adapters/mongoUsers.js';
import { createFindUserNames } from './modules/auth/application/findUserNames.js';
import { createLogin } from './modules/auth/application/login.js';
import { can } from './modules/auth/domain/permissions.js';
import { dashboardRoutes, orderRoutes, spreadsheetCheckRoutes } from './modules/billing/adapters/billingRoutes.js';
import { invoicePreviewRoutes, invoiceRoutes } from './modules/billing/adapters/invoiceRoutes.js';
import { createMongoInvoices } from './modules/billing/adapters/mongoInvoices.js';
import { createReadLegacySheet } from './modules/billing/adapters/mongoLegacySheet.js';
import { createCheckSpreadsheet } from './modules/billing/application/checkSpreadsheet.js';
import { createCreateInvoice } from './modules/billing/application/createInvoice.js';
import { createGetDashboard } from './modules/billing/application/dashboard.js';
import { createFindLineWarnings } from './modules/billing/application/findLineWarnings.js';
import { createIsSubstituteInvoiced } from './modules/billing/application/isSubstituteInvoiced.js';
import { createListOrderFigures } from './modules/billing/application/listOrderFigures.js';
import { createLoadBillability } from './modules/billing/application/loadBillability.js';
import { createLoadOrder } from './modules/billing/application/loadOrder.js';
import { createReadInvoices } from './modules/billing/application/readInvoices.js';
import { createReadOrders } from './modules/billing/application/readOrders.js';
import { customerRoutes } from './modules/catalog/adapters/customerRoutes.js';
import { createMongoCustomers } from './modules/catalog/adapters/mongoCustomers.js';
import { createMongoSuppliers } from './modules/catalog/adapters/mongoSuppliers.js';
import { createMongoUnitConversions } from './modules/catalog/adapters/mongoUnitConversions.js';
import { createChangePolicy } from './modules/catalog/application/changePolicy.js';
import { createFindCustomers } from './modules/catalog/application/findCustomers.js';
import { createFindSupplier, createFindSupplierNames } from './modules/catalog/application/findSupplier.js';
import { createGetCustomer } from './modules/catalog/application/getCustomer.js';
import { createListUnitConversions } from './modules/catalog/application/listUnitConversions.js';
import { exceptionRoutes } from './modules/exceptions/adapters/exceptionRoutes.js';
import { createMongoExceptionAcks } from './modules/exceptions/adapters/mongoExceptionAcks.js';
import { createHandleException } from './modules/exceptions/application/handleException.js';
import { createListExceptions } from './modules/exceptions/application/listExceptions.js';
import { createMongoPurchaseOrders } from './modules/orders/adapters/mongoPurchaseOrders.js';
import { createMongoSalesOrders } from './modules/orders/adapters/mongoSalesOrders.js';
import { createFindPoLines, createFindPoLinesOfSalesOrders } from './modules/orders/application/findPoLines.js';
import { createReadSalesOrders } from './modules/orders/application/readSalesOrders.js';
import { parseShipmentCsv } from './modules/shipments/adapters/csvShipmentFile.js';
import { importRoutes } from './modules/shipments/adapters/importRoutes.js';
import { createMongoShipmentFiles } from './modules/shipments/adapters/mongoShipmentFiles.js';
import { createMongoShipmentLines } from './modules/shipments/adapters/mongoShipmentLines.js';
import { createFindOwnPartNumber } from './modules/shipments/application/findOwnPartNumber.js';
import { createFindShipmentLines } from './modules/shipments/application/findShipmentLines.js';
import { createFindUnmatchedShipmentLines } from './modules/shipments/application/findUnmatchedShipmentLines.js';
import { createImportJobs } from './modules/shipments/application/importJobs.js';
import { createImportShipmentFiles } from './modules/shipments/application/importShipmentFiles.js';
import { createReadImport } from './modules/shipments/application/readImport.js';
import { createSerialQueue } from './modules/shipments/application/serialQueue.js';
import { approvalRoutes } from './modules/substitutions/adapters/approvalRoutes.js';
import { createMongoApprovals } from './modules/substitutions/adapters/mongoApprovals.js';
import { createFindApprovals } from './modules/substitutions/application/findApprovals.js';
import { createRecordApproval } from './modules/substitutions/application/recordApproval.js';
import { createRevokeApproval } from './modules/substitutions/application/revokeApproval.js';
import { createViewApprovals } from './modules/substitutions/application/viewApprovals.js';
import { systemClock } from './shared/clock.js';
import { withTransaction } from './shared/db/withTransaction.js';
import { createErrorHandler, notFoundHandler } from './shared/http/errorHandler.js';
import { createGuards } from './shared/http/guards.js';
import { healthRouter } from './shared/http/health.js';
import { limitPerMinute } from './shared/http/rateLimit.js';

/** Files wait in memory, at most 2 MB each, so this is at most 60 MB: three full uploads. */
const MAX_QUEUED_IMPORTS = 30;

/** @typedef {ReturnType<typeof wireUseCases>} UseCases */

/**
 * Connects every module's use cases to their adapters and to each other. The
 * API, the start-up code and scripts all call the same use cases.
 * @param {{
 *   connection: import('mongoose').Connection,
 *   logger: import('./shared/logger.js').Logger,
 *   jwtSecret: string,
 *   clock?: import('./shared/clock.js').Clock
 * }} deps
 */
export function wireUseCases({ connection, logger, jwtSecret, clock = systemClock }) {
  const tokens = createJwtTokens({ secret: jwtSecret, clock });
  const users = createMongoUsers(connection);
  const findUserNames = createFindUserNames({ users });

  const customers = createMongoCustomers(connection);
  const getCustomer = createGetCustomer({ customers });
  const suppliers = createMongoSuppliers(connection);
  const findSupplier = createFindSupplier({ suppliers });
  const purchaseOrders = createMongoPurchaseOrders(connection);
  const findPoLinesOfSalesOrders = createFindPoLinesOfSalesOrders({ purchaseOrders });
  const approvals = createMongoApprovals(connection);

  const shipmentFiles = createMongoShipmentFiles(connection);
  const shipmentLines = createMongoShipmentLines(connection);
  const importQueue = createSerialQueue({
    capacity: MAX_QUEUED_IMPORTS,
    onError: (error) => logger.error({ err: error }, 'An import job could not record its result'),
  });

  const auditEvents = createMongoAuditEvents(connection);
  const recordAuditEvent = createRecordAuditEvent({ auditEvents, clock });
  const invoices = createMongoInvoices(connection);
  /** @type {import('./modules/billing/application/ports.js').InTransaction} */
  const inTransaction = (work) => withTransaction(connection, work);

  const { listSalesOrders, getSalesOrder } = createReadSalesOrders({ salesOrders: createMongoSalesOrders(connection) });
  const loadBillability = createLoadBillability({
    findCustomers: createFindCustomers({ customers }),
    findPoLines: findPoLinesOfSalesOrders,
    findShipmentLines: createFindShipmentLines({ lines: shipmentLines }),
    findApprovals: createFindApprovals({ approvals }),
    listUnitConversions: createListUnitConversions({ unitConversions: createMongoUnitConversions(connection) }),
    invoices,
  });
  const loadOrder = createLoadOrder({ getSalesOrder, loadBillability });
  const findSupplierNames = createFindSupplierNames({ suppliers });

  const exceptionAcks = createMongoExceptionAcks(connection);
  const { currentQueues, listExceptions } = createListExceptions({
    listOrderFigures: createListOrderFigures({ listSalesOrders, loadBillability }),
    findUnmatchedShipmentLines: createFindUnmatchedShipmentLines({ lines: shipmentLines }),
    findSupplierNames,
    findUserNames,
    acks: exceptionAcks,
  });

  return {
    orders: { listSalesOrders, getSalesOrder },
    billing: {
      getDashboard: createGetDashboard({ listSalesOrders, loadBillability, clock }),
      checkSpreadsheet: createCheckSpreadsheet({
        listSalesOrders,
        loadBillability,
        readLegacySheet: createReadLegacySheet(connection),
      }),
      ...createReadOrders({
        listSalesOrders,
        loadBillability,
        loadOrder,
        findSupplierNames,
        findUserNames,
      }),
      ...createReadInvoices({ loadOrder, invoices }),
      createInvoice: createCreateInvoice({ loadOrder, invoices, recordAuditEvent, inTransaction, clock }),
    },
    customers: {
      listCustomers: customers.list,
      getCustomer,
      changePolicy: createChangePolicy({ customers, getCustomer, recordAuditEvent, inTransaction }),
    },
    substitutions: {
      listApprovals: approvals.list,
      recordApproval: createRecordApproval({
        approvals,
        getSalesOrder,
        findPoLines: findPoLinesOfSalesOrders,
        findOwnPartNumber: createFindOwnPartNumber({ findSupplier }),
        recordAuditEvent,
        inTransaction,
        clock,
      }),
      revokeApproval: createRevokeApproval({
        approvals,
        isSubstituteInvoiced: createIsSubstituteInvoiced({ loadOrder, invoices }),
        recordAuditEvent,
        inTransaction,
      }),
      viewApprovals: createViewApprovals({ findUserNames }),
    },
    exceptions: {
      listExceptions,
      handleException: createHandleException({
        currentQueues,
        acks: exceptionAcks,
        findUserNames,
        recordAuditEvent,
        inTransaction,
        clock,
      }),
    },
    audit: { listAuditEvents: createListAuditEvents({ auditEvents, findUserNames }) },
    auth: {
      login: createLogin({ users, passwordMatches, tokens }),
      getUser: users.findById,
      readToken: tokens.read,
    },
    imports: {
      importShipmentFiles: createImportShipmentFiles({
        files: shipmentFiles,
        lines: shipmentLines,
        parseFile: parseShipmentCsv,
        findSupplier,
        findPoLines: createFindPoLines({ purchaseOrders }),
        recordAuditEvent,
        inTransaction,
        queue: importQueue,
        clock,
        logger,
      }),
      waitForImports: importQueue.idle,
      readImport: createReadImport({
        files: shipmentFiles,
        findLineWarnings: createFindLineWarnings({ listSalesOrders, loadBillability }),
      }),
      ...createImportJobs({ files: shipmentFiles }),
    },
  };
}

/**
 * @typedef {object} AppDeps
 * @property {import('./shared/config.js').Config} config
 * @property {import('./shared/logger.js').Logger} logger
 * @property {() => Promise<boolean>} isDbUp
 * @property {UseCases} useCases
 * @property {string} [clientDist] Folder of the built client to serve; omit when Vite serves it (dev, tests).
 */

/**
 * Builds the HTTP app: mounts each module's routes on its use cases.
 * @param {AppDeps} deps
 * @returns {import('express').Express}
 */
export function createApp({ config, logger, isDbUp, useCases, clientDist }) {
  const app = express();
  app.disable('x-powered-by');
  // Behind a proxy, the rate limits need the visitor's address instead of the proxy's.
  app.set('trust proxy', config.trustProxyHops);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  const { requireSignIn, requirePermission } = createGuards({ readToken: useCases.auth.readToken, can });

  app.use('/api', healthRouter(isDbUp));
  app.use('/api/auth/login', limitPerMinute(10), loginRoutes(useCases.auth));
  app.use('/api/auth/me', requireSignIn, meRoutes(useCases.auth));
  app.post('/api/imports', limitPerMinute(30));
  app.use('/api/imports', requirePermission('shipments:import'), importRoutes(useCases.imports));
  app.use('/api/dashboard', requirePermission('dashboard:read'), dashboardRoutes(useCases.billing));
  app.use('/api/orders/:so/invoice-preview', requirePermission('invoice:create'), invoicePreviewRoutes(useCases.billing));
  app.use('/api/orders', requirePermission('orders:read'), orderRoutes(useCases.billing));
  app.use(
    '/api/spreadsheet-check',
    requirePermission('spreadsheet-check:read'),
    spreadsheetCheckRoutes(useCases.billing),
  );
  app.post('/api/invoices', requirePermission('invoice:create'));
  app.use('/api/invoices', requirePermission('invoice:read'), invoiceRoutes(useCases.billing));
  app.use('/api/substitutions', requirePermission('substitutions:manage'), approvalRoutes(useCases.substitutions));
  app.use('/api/customers', requirePermission('customers:manage'), customerRoutes(useCases.customers));
  app.use('/api/exceptions', requirePermission('exceptions:manage'), exceptionRoutes(useCases.exceptions));
  app.use('/api/audit', requirePermission('audit:read'), auditRoutes(useCases.audit));
  // Unknown API paths get a JSON 404 rather than falling through to the client app.
  app.use('/api', notFoundHandler);

  if (clientDist) {
    app.use(express.static(clientDist));
    // Client-side routes (e.g. /login) all load the single-page app.
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));
  return app;
}
