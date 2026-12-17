# Security Specification — Pizarra Táctica Pro Cloud & SaaS

## 1. Data Invariants
1. **User Workspace Isolation:** Only the verified owner (`request.auth.uid == userId`) can read or write `/users/{userId}` and `/users/{userId}/plays/{playId}`.
2. **Subscription & Trial Tamper Resistance:** `/users/{userId}/billing/subscription` allows `get` only for the owner (`allow list: if false`). On client `create`, only `plan == 'trial'` and `status == 'trialing'` with `trialStartedAt == request.time` and `trialEndsAt <= request.time + duration.value(15, 'd')` is permitted once. Client `update` and `delete` are denied (`allow update, delete: if false`) so users cannot self-upgrade to `pro`/`club` or reset/extend their trial; paid entitlements must be provisioned by verified server webhooks.
3. **Multi-Sport Play Schema & Size Integrity:** Every play document must have a valid ID (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), valid `sport` (if present, in `rugby | football | basketball | volleyball | hockey | handball`), valid `mode` (`lineout | team | full | half | setpiece`), valid `phase` (`attack | defense`), bounded `name` (`1..120`), bounded `notes` (`<= 2000`), `steps` (`1..40`), `celulas` (`<= 20`), `redPlayers` (`<= 24`), and server-enforced `createdAt`/`updatedAt == request.time`.
4. **Club Membership Gate & Play Read Acks:** Only active members of `/clubs/{clubId}/members/{uid}` (or club owner) can read `/clubs/{clubId}`, `/clubs/{clubId}/plays/{playId}`, and `/clubs/{clubId}/plays/{playId}/acks/{memberId}`. Players can mark their own read ack (`uid == memberId == request.auth.uid`) without gaining write permission on club plays.
5. **Role Escalation Prevention:** Joining a club via `/clubInvites/{inviteCode}` strictly binds `incoming().role` to the owner-created `/clubInvites/{inviteCode}.defaultRole` (`'coach'` only for staff invite codes; `'player'` for player invite codes). A user with a player code cannot forge `'coach'`. Only the club owner (`clubs/{clubId}.ownerId`) can manually promote/demote members or generate/revoke invites.
6. **Invite Non-Enumeration:** `/clubInvites/{inviteCode}` allows `get` only by signed-in users who know the exact code (`allow list: if false;`).
7. **Live Collaborative Session Control:** `/clubs/{clubId}/sessions/{sessionId}` is readable only by active club members (`allow list: if false;`). Creating or updating the live session requires `isClubCoach(clubId)`. Players have strict read-only access in live sessions. When `allowCoEdit == false`, only the current session host or club owner can push updates.
8. **Presence Isolation:** `/clubs/{clubId}/presence/{memberId}` is readable only by club members, and each user can only create/update their own presence document (`uid == memberId == request.auth.uid`) with server timestamp `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Play Read/Write:** User B attempts to read or create `/users/userA/plays/play1`. -> `PERMISSION_DENIED`
2. **Self-Upgrade Subscription Spoof:** User A creates or updates `/users/userA/billing/subscription` with `plan: 'club'`, `status: 'active'`. -> `PERMISSION_DENIED`
3. **Trial Extension Spoof:** User A updates `/users/userA/billing/subscription` to extend `trialEndsAt` or deletes and recreates trial. -> `PERMISSION_DENIED`
4. **Self-Privilege Escalation on Player Invite Join:** User B joins a club using a `defaultRole: 'player'` invite code while sending `role: 'coach'`. -> `PERMISSION_DENIED`
5. **Unverified Email Write:** User with `email_verified: false` attempts to write a play, club, billing trial, or live session. -> `PERMISSION_DENIED`
6. **Timestamp Forgery:** User A sets `createdAt`, `updatedAt`, `seenAt`, or `lastActiveAt` to a past client timestamp. -> `PERMISSION_DENIED`
7. **Immutable Owner Tampering:** User A updates `ownerId` or `createdAt` on an existing play or session. -> `PERMISSION_DENIED`
8. **ID & Sport Enum Poisoning:** User A writes `/users/userA/plays/bad$id` or `sport: 'quidditch'`. -> `PERMISSION_DENIED`
9. **Player Write Attempt in Club or Live Session:** Club member with `role: 'player'` tries to write `/clubs/{clubId}/plays/{playId}` or `/clubs/{clubId}/sessions/active`. -> `PERMISSION_DENIED`
10. **Invite Enumeration:** Signed-in user runs `list` query on `/clubInvites`. -> `PERMISSION_DENIED`
11. **Host-Locked Session Hijack:** Co-coach tries to update `/clubs/{clubId}/sessions/active` when `allowCoEdit == false`, or mutate `hostUid`. -> `PERMISSION_DENIED`
12. **Oversized Array / String Payload (Denial of Wallet):** User writes `steps` with `> 40` items, `strokes` with `> 120` items, or `name` with `> 120` chars. -> `PERMISSION_DENIED`
13. **Cross-Member Read Ack Forgery:** User B writes `/clubs/club_1/plays/play_1/acks/userA` pretending User A read the play. -> `PERMISSION_DENIED`
14. **Rugby Squad Division Tampering or Oversized Roster:** User writes `/users/userA/rugbySquads/cuarta` (invalid division enum) or `players` with `> 23` items. -> `PERMISSION_DENIED`
15. **Player Writing Club Matchday Squad:** Club member with `role: 'player'` tries to update `/clubs/club_1/rugbySquads/primera`. -> `PERMISSION_DENIED`
