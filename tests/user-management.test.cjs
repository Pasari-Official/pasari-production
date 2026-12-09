const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEmail, isValidWorkEmail, hasDuplicateEmail, hasDuplicateRoleName, nextUserId, isLastActiveSuperAdmin } = require('../.test-build/user-management.js');
const users = [
  { id: 'USR-001', name: 'Fajar', email: 'Fajar@pasari.id', role: 'Super Admin', branch: 'HO', status: 'Aktif', last: 'Now' },
  { id: 'USR-003', name: 'Nadia', email: 'nadia@pasari.id', role: 'Sales Manager', branch: 'HO', status: 'Aktif', last: 'Now' },
];
test('normalizes and validates work email', () => { assert.equal(normalizeEmail(' Fajar@PASARI.ID '), 'fajar@pasari.id'); assert.equal(isValidWorkEmail('a@pasari.id'), true); assert.equal(isValidWorkEmail('invalid'), false); });
test('blocks duplicate email but allows current user to retain own email', () => { assert.equal(hasDuplicateEmail(users, 'FAJAR@pasari.id'), true); assert.equal(hasDuplicateEmail(users, ' Fajar@pasari.id ', 'USR-001'), false); });
test('role names are unique without case sensitivity', () => { assert.equal(hasDuplicateRoleName([{ name: 'Sales Manager' }], ' sales manager '), true); assert.equal(hasDuplicateRoleName([{ name: 'Sales Manager' }], 'Branch Lead'), false); });
test('new user IDs remain unique after deleting a middle record', () => { assert.equal(nextUserId(users), 'USR-004'); });
test('the final active Super Admin cannot be disabled, but one of several can', () => { assert.equal(isLastActiveSuperAdmin(users, 'USR-001'), true); const moreAdmins = [...users, { ...users[0], id: 'USR-004' }]; assert.equal(isLastActiveSuperAdmin(moreAdmins, 'USR-001'), false); });
