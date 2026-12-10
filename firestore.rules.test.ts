/**
 * Dirty Dozen Security Rule Verification Matrix for AD NUTRITION HUB.
 * Run against Firebase Firestore Emulator with @firebase/rules-unit-testing.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: string;
}

export const dirtyDozenCases: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Role on Signup',
    collection: '/users/cust_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ uid: "cust_1", role: "admin", ... }',
  },
  {
    id: 2,
    name: 'Role Escalation on Profile Update',
    collection: '/users/cust_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ role: "admin" } by non-admin owner',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    collection: '/users/cust_2',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'GET /users/cust_2 authenticated as cust_1',
  },
  {
    id: 4,
    name: 'Unscoped Order Collection List',
    collection: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'LIST /orders without where(userId == uid) as customer',
  },
  {
    id: 5,
    name: 'Spoofed Order Owner ID',
    collection: '/orders/ord_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ userId: "cust_2", status: "Placed", ... } sent by cust_1',
  },
  {
    id: 6,
    name: 'Order Status Shortcutting',
    collection: '/orders/ord_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Customer updating status directly from Placed to Shipped',
  },
  {
    id: 7,
    name: 'Terminal State Tampering',
    collection: '/orders/ord_delivered',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Customer cancelling an already Delivered order',
  },
  {
    id: 8,
    name: 'Shadow Field Injection',
    collection: '/users/cust_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ name: "Test", isVerifiedAdmin: true }',
  },
  {
    id: 9,
    name: 'Document ID Poisoning',
    collection: '/reviews/bad$id with spaces',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Invalid non-alphanumeric document ID exceeding regex guard',
  },
  {
    id: 10,
    name: 'Orphaned Review Creation',
    collection: '/reviews/rev_orphan',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'productId references non-existent /products/missing_sku',
  },
  {
    id: 11,
    name: 'Backdated Timestamp Tampering',
    collection: '/orders/ord_backdated',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'createdAt set to client Timestamp != request.time',
  },
  {
    id: 12,
    name: 'Unverified Admin Email Spoof',
    collection: '/products/prod_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Token email matches admin email but email_verified is false',
  },
];
