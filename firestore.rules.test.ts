export interface DirtyDozenCase {
  id: string;
  description: string;
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated write to /portfolio/main',
    expected: 'PERMISSION_DENIED',
    payload: { auth: null, path: '/portfolio/main', op: 'update' },
  },
  {
    id: 'DD-02',
    description: 'Authenticated non-admin write to /portfolio/main',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'attacker', email_verified: true }, path: '/portfolio/main', op: 'update' },
  },
  {
    id: 'DD-03',
    description: 'Unverified admin email spoof attempt',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'spoof', email: 'jahidhasanpciu@gmail.com', email_verified: false }, path: '/portfolio/main', op: 'update' },
  },
  {
    id: 'DD-04',
    description: 'Shadow ghost key injection in /portfolio/main',
    expected: 'PERMISSION_DENIED',
    payload: { ghostKey: true },
  },
  {
    id: 'DD-05',
    description: 'Identity spoofing with mismatched updatedBy UID',
    expected: 'PERMISSION_DENIED',
    payload: { updatedBy: 'someone-else-uid' },
  },
  {
    id: 'DD-06',
    description: 'Client-forged updatedAt timestamp instead of server request.time',
    expected: 'PERMISSION_DENIED',
    payload: { updatedAt: '2026-01-01T00:00:00Z' },
  },
  {
    id: 'DD-07',
    description: 'Resource poisoning via oversized profile.name (>120 chars)',
    expected: 'PERMISSION_DENIED',
    payload: { profile: { name: 'A'.repeat(250), role: 'Exec', email: 'a@b.com' } },
  },
  {
    id: 'DD-08',
    description: 'Applicant self-approving /adminRequests/{uid} with status=approved',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'applicant', status: 'approved' },
  },
  {
    id: 'DD-09',
    description: 'Applicant creating /adminRequests/{otherUid} with mismatched UID/email',
    expected: 'PERMISSION_DENIED',
    payload: { docId: 'otherUid', email: 'victim@example.com' },
  },
  {
    id: 'DD-10',
    description: 'Non-primary user listing /adminRequests to scrape applicant emails',
    expected: 'PERMISSION_DENIED',
    payload: { op: 'list', path: '/adminRequests' },
  },
  {
    id: 'DD-11',
    description: 'Privilege escalation self-create on /admins/{uid}',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'attacker', email_verified: true }, path: '/admins/attacker', op: 'create' },
  },
  {
    id: 'DD-12',
    description: 'Non-atomic approval of /adminRequests/{uid} without creating /admins/{uid}',
    expected: 'PERMISSION_DENIED',
    payload: { path: '/adminRequests/applicant', status: 'approved', missingAdminDoc: true },
  },
];
