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
    payload: { ownerId: 'userB', id: 'play_1', mode: 'lineout', phase: 'attack', name: 'Hijack' }
  },
  {
    id: 2,
    name: 'Shadow field injection denied',
    collectionPath: 'users/userA/plays/play_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'play_2', ownerId: 'userA', isAdmin: true }
  },
  {
    id: 3,
    name: 'Self-privilege escalation to coach on club join denied',
    collectionPath: 'clubs/club_1/members/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userB', clubId: 'club_1', role: 'coach', inviteCode: 'RUGBY-2026' }
  },
  {
    id: 4,
    name: 'Unverified email write denied',
    collectionPath: 'users/userUnverified/plays/play_4',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Client-forged createdAt timestamp denied',
    collectionPath: 'users/userA/plays/play_5',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' }
  },
  {
    id: 6,
    name: 'Immutable ownerId mutation on update denied',
    collectionPath: 'users/userA/plays/play_6',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'userB' }
  },
  {
    id: 7,
    name: 'Invalid document ID characters denied',
    collectionPath: 'users/userA/plays/bad$id!',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Mismatched inviteCode for club join denied',
    collectionPath: 'clubs/club_1/members/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userB', clubId: 'club_1', role: 'player', inviteCode: 'OTHER-CLUB' }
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
    name: 'Spoofed presence document for another user denied',
    collectionPath: 'clubs/club_1/presence/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', clubId: 'club_1', editingLive: true }
  }
];
