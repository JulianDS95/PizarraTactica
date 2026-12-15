# Security Specification — Pizarra Rugby Cloud Sync

## 1. Data Invariants
1. **User Workspace Isolation:** Only the verified owner (`request.auth.uid == userId`) can read or write `/users/{userId}` and `/users/{userId}/plays/{playId}`.
2. **Play Schema & Size Integrity:** Every play document must have a valid ID (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), valid `mode` (`lineout` | `team`), valid `phase` (`attack` | `defense`), bounded `name` (`1..120`), bounded `notes` (`<= 2000`), `steps` (`1..40`), `celulas` (`<= 20`), `redPlayers` (`<= 20`), and server-enforced `createdAt`/`updatedAt == request.time`.
3. **Club Membership Gate:** Only active members of `/clubs/{clubId}/members/{uid}` (or club owner) can read `/clubs/{clubId}` and `/clubs/{clubId}/plays/{playId}`.
4. **Role Escalation Prevention:** Joining a club via `/clubInvites/{inviteCode}` strictly binds `incoming().role` to the owner-created `/clubInvites/{inviteCode}.defaultRole` (`'coach'` only for the staff invite code; `'player'` for plantel/legacy invite codes). A user with a player code cannot forge `'coach'`. Only the club owner (`clubs/{clubId}.ownerId`) can manually change roles or generate/revoke invites.
5. **Invite Non-Enumeration:** `/clubInvites/{inviteCode}` allows `get` only by signed-in users who know the exact code (`allow list: if false;`).
6. **Live Collaborative Session Control:** `/clubs/{clubId}/sessions/{sessionId}` is readable only by active club members (`allow list: if false;`). Creating or updating the live session requires `isClubCoach(clubId)`. When `allowCoEdit == false`, only the current session host (`hostUid == request.auth.uid`) or club owner can push updates; non-host coaches cannot hijack `hostUid` or `allowCoEdit`.
7. **Presence Isolation:** `/clubs/{clubId}/presence/{memberId}` is readable only by club members, and each user can only create/update their own presence document (`uid == memberId == request.auth.uid`) with server timestamp `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Play Read/Write:** User B attempts to read or create `/users/userA/plays/play1`. -> `PERMISSION_DENIED`
2. **Shadow Field Injection:** User A creates a play with extra field `isAdmin: true`. -> `PERMISSION_DENIED`
3. **Self-Privilege Escalation on Player Invite Join:** User B joins a club using a `defaultRole: 'player'` invite code while sending `role: 'coach'`. -> `PERMISSION_DENIED`
4. **Unverified Email Write:** User with `email_verified: false` attempts to write a play, club, or live session. -> `PERMISSION_DENIED`
5. **Timestamp Forgery:** User A sets `createdAt`, `updatedAt`, or `lastActiveAt` to a past client timestamp. -> `PERMISSION_DENIED`
6. **Immutable Owner Tampering:** User A updates `ownerId` or `createdAt` on an existing play or session. -> `PERMISSION_DENIED`
7. **ID Poisoning:** User A writes `/users/userA/plays/bad$id` or 200-char ID. -> `PERMISSION_DENIED`
8. **Invalid Invite Code Spoof:** User B joins `clubA` using an invite code belonging to `clubB` or inactive invite. -> `PERMISSION_DENIED`
9. **Player Write Attempt in Club or Live Session:** Club member with `role: 'player'` tries to write `/clubs/{clubId}/plays/{playId}` or `/clubs/{clubId}/sessions/active`. -> `PERMISSION_DENIED`
10. **Invite Enumeration:** Signed-in user runs `list` query on `/clubInvites`. -> `PERMISSION_DENIED`
11. **Host-Locked Session Hijack:** Co-coach tries to update `/clubs/{clubId}/sessions/active` when `allowCoEdit == false`, or mutate `hostUid`. -> `PERMISSION_DENIED`
12. **Oversized Array / String Payload (Denial of Wallet):** User writes `steps` with `> 40` items, `strokes` with `> 120` items, or `name` with `> 120` chars. -> `PERMISSION_DENIED`

