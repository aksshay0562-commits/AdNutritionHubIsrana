# Security Specification — AD NUTRITION HUB

## 1. Data Invariants
1. **Catalog Integrity**: Products (`/products/{productId}`), categories (`/categories/{categoryId}`), and store settings (`/storeMeta/{docId}`) are publicly readable for storefront browsing, but exclusively writable by verified admins (`isAdmin()`).
2. **PII Isolation**: Customer profiles (`/users/{userId}`), orders (`/orders/{orderId}`), and enquiries (`/enquiries/{enquiryId}`) contain phone numbers, emails, and shipping addresses; read/list access is strictly restricted to the owning user (`request.auth.uid`) or verified admins.
3. **No Privilege Escalation**: Users registering a profile under `/users/{userId}` can only create `role: "customer"` and can never modify their `role` field on update.
4. **Relational Consistency**: Reviews under `/reviews/{reviewId}` must reference an existing product via `exists(/databases/$(database)/documents/products/$(incoming().productId))` and strictly match `incoming().userId == request.auth.uid`.
5. **Order State Machine & Terminal Locking**: Customers can only create orders with initial `status: "Placed"` and `userId == request.auth.uid`. Customers may only transition their own order from `Placed` to `Cancelled`. Terminal orders (`Delivered`, `Cancelled`) are locked against non-admin updates.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`, and `createdAt` is immutable on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Assigned Admin Role**: `POST /users/{uid}` with `{ role: "admin", ... }` as a regular customer.
2. **Role Escalation Update**: `PATCH /users/{uid}` changing `role` from `"customer"` to `"admin"`.
3. **PII Cross-User Read**: `GET /users/{otherUid}` as an authenticated non-admin user.
4. **Unscoped Order Scraping**: `LIST /orders` without `where('userId', '==', uid)` as a regular customer.
5. **Spoofed Order Owner**: `POST /orders/{orderId}` setting `userId` to another user's UID.
6. **Order Status Shortcutting**: `POST /orders/{orderId}` setting initial `status: "Delivered"` or `paymentStatus: "Paid"` via COD bypass, or customer updating `status` directly to `"Shipped"`.
7. **Terminal State Tampering**: Customer updating an order whose existing `status` is `"Delivered"` or `"Cancelled"`.
8. **Shadow Field Injection**: `PATCH /users/{uid}` adding ghost key `isVerifiedAdmin: true`.
9. **ID Poisoning**: Creating `/orders/` or `/reviews/` with a 500-character invalid document ID containing `$` or spaces.
10. **Orphaned Review Creation**: `POST /reviews/{reviewId}` with `productId: "nonexistent-product-999"`.
11. **Backdated Timestamp Tampering**: Creating an order or review with a client-forged `createdAt` not equal to `request.time`.
12. **Unverified Admin Email Spoof**: Attempting admin product write with `email: "malikakshay075@gmail.com"` when `email_verified == false`.
