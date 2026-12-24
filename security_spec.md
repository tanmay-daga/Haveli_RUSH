# Security Specification — Haveli Rush Shared Roster & Audio

## 1. Data Invariants
1. **Public Read / Owner Write**: All players (including unauthenticated visitors) can read public game configuration (`gameConfig/main`), the 5 character slots (`characters/char-1` .. `char-5`), and shared audio tracks (`audioTracks/{trackId}` and its `chunks`). Only the verified owner (`request.auth.token.email == 'tanmaydaga27@gmail.com'` with `request.auth.token.email_verified == true`) can create, update, or delete any document.
2. **No PII Stored**: None of the public collections contain email addresses, phone numbers, or addresses. Only `updatedBy` (opaque Firebase Auth UID) is stored.
3. **Strict Path & Slot Boundaries**:
   - `gameConfig` allows only document ID `'main'`.
   - `characters` allows only `'char-1'`, `'char-2'`, `'char-3'`, `'char-4'`, `'char-5'` and `slotIndex` between 1 and 5.
   - `audioTracks` allows only `'bg-song'`, `'meme-jump'`, `'meme-dodge'`, `'meme-milestone'`, `'meme-closeCall'`, `'meme-combo'`, `'meme-gameOver'`.
   - `chunks` belong strictly to an existing parent `audioTracks/{trackId}` doc and have bounded `index` (0..23) and chunk payload size (`<= 480000` chars).
4. **Strict Keys & Types**: Every document validates exact required and allowed keys (`hasAll` + `hasOnly`), string length bounds, pattern matching, and server-side timestamps (`request.time`).
5. **Immutable Identity / Owner Integrity**: `updatedBy` must equal `request.auth.uid` on every write.
6. **Master Gate on Subcollections**: Reading or writing `/audioTracks/{trackId}/chunks/{chunkId}` verifies the parent `audioTracks/{trackId}` exists and `isPublic == true`.

## 2. Dirty Dozen Attack Payloads (All Must Be Denied)
1. Unauthenticated write to `characters/char-1` with `{ name: "Hacked" }`.
2. Signed-in non-owner (`other@example.com`, `email_verified: true`) write to `characters/char-1`.
3. Spoofed unverified owner (`tanmaydaga27@gmail.com`, `email_verified: false`) update to `gameConfig/main`.
4. Shadow field injection on `characters/char-1` adding `isAdmin: true`.
5. Oversized `name` (19+ characters) on `characters/char-2`.
6. Oversized `photoDataUrl` (> 120,000 chars) or non-image `javascript:` scheme on `characters/char-1`.
7. Invalid document ID `characters/char-999` or `gameConfig/other`.
8. Spoofed `updatedBy` UID different from `request.auth.uid` on `audioTracks/bg-song`.
9. Client-forged `updatedAt` timestamp not equal to `request.time`.
10. Unbounded chunk index (`index: 99`) or oversized chunk payload (`data.size() > 480000`).
11. Orphan chunk creation under a non-existent parent `audioTracks/missing/chunks/0`.
12. Query listing `characters` or `audioTracks` without matching `isPublic == true` (or reading non-public doc).

## 3. Manual Verification Matrix
All 12 attack payloads above are explicitly blocked by the `isAdmin()`, `isValid*()`, `isValidId()`, `hasAll/hasOnly`, `request.time`, `exists()`, and `resource.data.isPublic == true` gates in `firestore.rules`.
