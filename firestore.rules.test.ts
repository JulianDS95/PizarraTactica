// Security verification specification tests for the Dirty Dozen attack vectors.
// Intended for execution with @firebase/rules-unit-testing against Firestore Emulator.

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-user play creation denied',
    collectionPath: 'users/userA/plays/play_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'userB', id: 'play_1', sport: 'football', mode: 'full', phase: 'attack', name: 'Hijack' }
  },
  {
    id: 2,
    name: 'Client-side paid subscription upgrade denied',
    collectionPath: 'users/userA/billing/subscription',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', plan: 'club', status: 'active' }
  },
  {
    id: 3,
    name: 'Trial extension update denied',
    collectionPath: 'users/userA/billing/subscription',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { trialEndsAt: '2099-01-01T00:00:00Z' }
  },
  {
    id: 4,
    name: 'Self-privilege escalation to coach on club join denied',
    collectionPath: 'clubs/club_1/members/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userB', clubId: 'club_1', role: 'coach', inviteCode: 'RUGBY-2026' }
  },
  {
    id: 5,
    name: 'Unverified email write denied',
    collectionPath: 'users/userUnverified/plays/play_4',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Client-forged createdAt timestamp denied',
    collectionPath: 'users/userA/plays/play_5',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' }
  },
  {
    id: 7,
    name: 'Immutable ownerId mutation on update denied',
    collectionPath: 'users/userA/plays/play_6',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'userB' }
  },
  {
    id: 8,
    name: 'Invalid sport enum or document ID denied',
    collectionPath: 'users/userA/plays/play_8',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'play_8', ownerId: 'userA', sport: 'invalid_sport' }
  },
  {
    id: 9,
    name: 'Player role attempting to write club play denied',
    collectionPath: 'clubs/club_1/plays/play_9',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Invite code collection list enumeration denied',
    collectionPath: 'clubInvites',
    operation: 'list',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Host-locked live session update by non-host coach denied',
    collectionPath: 'clubs/club_1/sessions/active',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { hostUid: 'userC', allowCoEdit: true }
  },
  {
    id: 12,
    name: 'Oversized steps (> 40) or live strokes (> 120) denied',
    collectionPath: 'clubs/club_1/sessions/active',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 13,
    name: 'Cross-member read ack forgery denied',
    collectionPath: 'clubs/club_1/plays/play_1/acks/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', displayName: 'Spoof' }
  },
  {
    id: 14,
    name: 'Non-admin client attempting plan=admin upgrade denied',
    collectionPath: 'users/userA/billing/subscription',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', plan: 'admin', status: 'active' }
  },
  {
    id: 15,
    name: 'Non-bootstrap user granting themselves entry in /appAdmins denied',
    collectionPath: 'appAdmins/attacker@example.com',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'attacker@example.com', linkedUid: 'userA', role: 'admin', unlimitedAccess: true }
  },
  {
    id: 16,
    name: 'Invalid rugby squad division enum denied',
    collectionPath: 'users/userA/rugbySquads/cuarta',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { division: 'cuarta', ownerId: 'userA', players: [] }
  },
  {
    id: 17,
    name: 'Player role attempting to write club rugby squad denied',
    collectionPath: 'clubs/club_1/rugbySquads/primera',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { division: 'primera', ownerId: 'userPlayer', clubId: 'club_1', players: [] }
  }
];
