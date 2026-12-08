# AQUARACE Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner Supremacy & Verified Email**: Only verified Google sign-in matching the bootstrapped owner email (`Sarang.semut3135@gmail.com`) has `owner` privileges. Unverified emails are always denied.
2. **Scoped Event Staff RBAC**: Staff roles (`event_admin`, `treasurer`, `timekeeper`) are stored in `/staffAccounts/{emailKey}` and strictly scoped to a single `event_id`. No user can self-assign a role or elevate to `owner`.
3. **PII Isolation**: Athlete contact PII (`whatsapp`, `email`, `ortu`, `pelatih`, `tempat_lahir`) is isolated in `/athletes/{athId}/private/contact` and strictly restricted to Owner and authorized Event Staff for that event.
4. **No Blanket Listing of Registrations / Athletes / Staff**: Public users cannot list `/registrations`, `/athletes`, or `/staffAccounts`. Public E-Ticket lookup uses exact single-doc `get` by `REG-XXXXXX`.
5. **Payment State Integrity**: Public registration creation MUST initialize `status_bayar == 'Belum Bayar'` and `bukti_bayar_url == null`. Public proof upload can ONLY transition `Belum Bayar` or `Ditolak` -> `Verifikasi` and ONLY mutate `['bukti_bayar_url', 'status_bayar']`. Only Owner, Event Admin, or Treasurer can mark `Lunas` or `Ditolak`.
6. **Timekeeper Least Privilege**: Timekeepers can ONLY update `['waktu', 'status_hasil']` on `/heatLanes/{laneId}` belonging to their assigned `event_id`.
7. **Referential & Temporal Integrity**: Child documents (`ageCategories`, `raceNumbers`, `athletes`, `registrations`, `regItems`, `heats`, `heatLanes`, `eventTemplates`) must reference an existing `event_id`, and `createdAt`/`updatedAt` timestamps must match `request.time`.
8. **Strict Key & Size Enforcement**: Every create/update validates allowed/required keys via `hasAll` + `hasOnly` / `affectedKeys().hasOnly(...)`, enforces `.size()` limits on all strings and bounded arrays (`relayMembers.size() <= 4`), and validates IDs via regex `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Owner Spoof**: Token with `email: "Sarang.semut3135@gmail.com"` and `email_verified: false` creating `/events/ev_1`.
2. **Self-Assigned Staff Role**: Unauthenticated or non-admin user creating `/staffAccounts/hacker_gmail_com` with `role: "event_admin"`.
3. **Privilege Escalation to Owner**: Event Admin attempting to create `/staffAccounts/x` with `role: "owner"`.
4. **Cross-Event Admin Tampering**: `event_admin` for `ev_A` attempting to update `/raceNumbers/rc_B` where `event_id == "ev_B"`.
5. **PII Scraping**: Public or unauthenticated user attempting `get` or `list` on `/athletes/ath_1/private/contact`.
6. **Public Registration List Scraping**: Public user attempting `list` on `/registrations` or `/athletes`.
7. **Payment Status Shortcut on Create**: Public registration creating `/registrations/REG-HACK1` with `status_bayar: "Lunas"`.
8. **Payment Self-Approval on Update**: Public user updating `/registrations/REG-123` setting `status_bayar: "Lunas"` or modifying `total_tagihan`.
9. **Shadow Field Injection**: Updating `/heatLanes/ln_1` with an extra ghost field `{ waktu: "00:30.00", status_hasil: "Finish", isVerified: true }`.
10. **Timekeeper Lane Hijacking**: Timekeeper updating `atlet_id` or `nomor_lintasan` on `/heatLanes/ln_1`.
11. **Oversized Relay Array Poisoning**: Creating `/regItems/ri_1` with `relayMembers` containing 10 entries (exceeding max 4) or non-string elements.
12. **Timestamp Forgery & ID Poisoning**: Creating `/events/bad..id` or backdating `createdAt` to a client-supplied timestamp instead of `request.time`.
