const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/formation-studio.js'), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const players = [{ id: 'starter' }, { id: 'bench' }, { id: 'new-player' }];
  const saved = {
    id: 'old-formation', teamId: 'team', seasonId: 'season', matchId: 'old-match',
    formation: '4-3-3', assignments: { '0-0': 'starter' },
    participantIds: ['starter', 'bench'], benchIds: ['bench'], captainId: 'starter'
  };
  const context = {
    state: { players, formations: [saved] }, composition: {},
    roster: () => players,
    playerAvailability: () => ({ status: 'injured' }),
    stats: () => new Map(players.map(p => [p.id, { injuries: 1 }])),
    playerCanPlay: () => 'natural',
    activeTeam: () => ({ id: 'team' }), activeSeasonId: () => 'season',
    message: () => {},
  };
  vm.createContext(context);
  vm.runInContext(source.slice(0, source.indexOf('function pitchArtwork()')), context);
  context.tacticalEnsure();
  return { context, saved };
}

test('une blessure actuelle ne retire ni titulaire, ni remplaçant, ni capitaine enregistrés', () => {
  const { context, saved } = fixture();
  const before = plain(saved);
  const loaded = context.tacticalNormalize(saved);
  assert.deepEqual(plain(loaded.assignments), saved.assignments);
  assert.deepEqual(plain(loaded.benchIds), saved.benchIds);
  assert.deepEqual(plain(loaded.participantIds), saved.participantIds);
  assert.equal(loaded.captainId, saved.captainId);
  assert.deepEqual(plain(saved), before);
  context.composition = loaded;
  context.tacticalEnsure();
  assert.deepEqual(plain(context.composition), plain(loaded));
});

test('les blessures statistiques seules ne filtrent pas une composition historique', () => {
  const { context, saved } = fixture();
  context.playerAvailability = () => ({ status: 'available' });
  assert.deepEqual(plain(context.tacticalNormalize(saved).participantIds), saved.participantIds);
});

test('un nouveau joueur blessé ne peut être ajouté au terrain ou au banc', () => {
  const { context, saved } = fixture();
  context.composition = context.tacticalNormalize(saved);
  const before = plain(context.composition);
  context.tacticalMove('new-player', 'bench');
  context.tacticalMove('new-player', '0-1');
  assert.deepEqual(plain(context.composition), before);
});

test('le retrait volontaire reste possible sans modifier la composition enregistrée', () => {
  const { context, saved } = fixture();
  const before = plain(saved);
  context.composition = context.tacticalNormalize(saved);
  context.tacticalMove('starter', 'remove');
  assert(!context.composition.participantIds.includes('starter'));
  assert.equal(context.composition.captainId, '');
  assert.deepEqual(plain(saved), before);
});

test('réenregistrer une composition conserve ses joueurs et les autres compositions', async () => {
  const { context, saved } = fixture();
  const other = { ...plain(saved), id: 'other-formation', matchId: 'other-match' };
  context.state.formations.push(other);
  context.composition = context.tacticalNormalize(saved);
  const before = plain(other);
  let written;
  let matches = [{ id: 'old-match', participantIds: ['starter', 'bench'] }];
  Object.assign(context, {
    fixtures: () => matches,
    club: () => ({ name: 'Club' }), tacticalCoachName: () => '',
    save: async (type, records) => { written = records; },
    changeMatches: async update => { matches = update(matches); },
    render: () => {}
  });
  vm.runInContext(source.slice(source.indexOf('async function tacticalSave()'), source.indexOf('function studioExportFilename(')), context);
  await context.tacticalSave();
  const record = written.find(item => item.id === saved.id);
  assert.deepEqual(plain(record.assignments), saved.assignments);
  assert.deepEqual(plain(record.benchIds), saved.benchIds);
  assert.equal(record.captainId, 'starter');
  assert.deepEqual(plain(matches[0].participantIds), saved.participantIds);
  assert.deepEqual(plain(written.find(item => item.id === other.id)), before);
});
