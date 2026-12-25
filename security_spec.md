# OtMag Security Specification

## 1. Data Invariants
1. Only a verified administrator (`danieloteng433@gmail.com` or UID present in `/admins/{uid}`) may add, suspend, update roles for, or remove records in `/approvedUsers/{emailKey}`.
2. A non-admin web user cannot self-approve by writing `status: 'approved'` to `/accessRequests/{uid}` or arbitrarily creating `/approvedUids/{uid}`.
3. A user may only self-create `/approvedUids/{request.auth.uid}` if a matching `/approvedUsers/{emailKey}` document already exists with `status == 'approved'`, matching verified `email`, and matching `role`.
4. All personal data (`email`, `phone`, `staffNumber`) is isolated: only the owning user or an Admin may read it. No blanket signed-in list queries exist.
5. Lesson note submissions (`/lessonSubmissions/{submissionId}`) can only be created or updated by Admins or actively approved users (`approvedUids/{uid}.status == 'approved'`).
6. All string lengths, enum allowlists, ID regexes (`^[a-zA-Z0-9_\-]+$`), immutable fields (`createdAt`, `authorUid`, `uid`, `email`), and server timestamps (`request.time`) are strictly enforced.

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated read of `/approvedUsers/alice_example_com` -> DENIED
2. Unverified email spoofing admin email `danieloteng433@gmail.com` (`email_verified: false`) -> DENIED
3. Regular user creating `/accessRequests/otherUid` -> DENIED
4. Regular user creating `/accessRequests/myUid` with `status: 'approved'` -> DENIED
5. Regular user updating `/accessRequests/myUid` to add shadow field `isAdmin: true` -> DENIED
6. Regular user listing all `/accessRequests` without ownership filter -> DENIED
7. Unapproved user creating `/approvedUids/myUid` without matching `/approvedUsers/{emailKey}` -> DENIED
8. Pre-added user trying to escalate role when claiming `/approvedUids/myUid` (`role: 'admin'` vs `'teacher'`) -> DENIED
9. Suspended user creating a `/lessonSubmissions/sub1` -> DENIED
10. Approved user injecting 2KB junk ID into `/lessonSubmissions/{hugeId}` -> DENIED
11. Approved user spoofing `authorUid` on `/lessonSubmissions/sub1` -> DENIED
12. Non-owner teacher updating another teacher's `/lessonSubmissions/sub1` title or authorUid -> DENIED
