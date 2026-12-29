const test = require('node:test');
const assert = require('node:assert/strict');
const { rankSources } = require('../api/assistant');

const ids = q => rankSources(q).map(d => d.id);

test('each question reaches the fact that answers it', () => {
  const cases = [
    ['What did he build for legal aid?', 'project-dlas'],
    ['Tell me about ShasthoGrid', 'project-shasthogrid'],
    ['Tell me about ProofA11y', 'project-proofa11y'],
    ['What is DIU Cyber-Guard?', 'project-diu-cyber-guard'],
    ['How does Agros work?', 'project-agros'],
    ['Tell me about ScopeLedger OS', 'project-scopeledger'],
    ['Is he available for freelance work?', 'availability'],
    ['What does he study?', 'education'],
    ['Does he know Rust?', 'skills-core'],
    ['What are his hobbies?', 'beyond'],
    ['What is the Science Universe?', 'lab-science'],
    ['Who is Razib?', 'overview']
  ];
  for (const [q, want] of cases) assert.equal(ids(q)[0], want, q);
});

test('"won" finds every achievement through synonyms', () => {
  const got = ids('Which hackathons has he won?');
  for (const want of ['ach-legaltech', 'ach-aignite', 'ach-agentx']) assert.ok(got.includes(want), want);
});

test('Bangla questions find the right facts', () => {
  assert.equal(ids('রাজিব কোন বিশ্ববিদ্যালয়ে পড়ে?')[0], 'education');
  const awards = ids('তিনি কী কী পুরস্কার জিতেছেন?');
  for (const want of ['ach-legaltech', 'ach-aignite', 'ach-agentx']) assert.ok(awards.includes(want), want);
  const projects = ids('তার প্রজেক্টগুলো কী কী?');
  for (const want of ['project-dlas', 'project-fieldshift', 'project-kormopath', 'project-kotha', 'project-shasthogrid', 'project-proofa11y', 'project-diu-cyber-guard', 'project-agros', 'project-scopeledger']) assert.ok(projects.includes(want), want);
});

test('a Bangla question that matches nothing still gets the overview to answer from', () => {
  assert.deepEqual(ids('আপনি কেমন আছেন?'), ['overview', 'contact']);
});

test('"Featured projects" reaches all nine featured projects', () => {
  const got = ids('Featured projects');
  for (const want of ['project-dlas', 'project-fieldshift', 'project-kormopath', 'project-kotha', 'project-shasthogrid', 'project-proofa11y', 'project-diu-cyber-guard', 'project-agros', 'project-scopeledger']) {
    assert.ok(got.includes(want), want);
  }
});

test('"Experience" includes learning journey, clubs and education', () => {
  const got = ids('Experience');
  for (const want of ['experience', 'clubs', 'education']) {
    assert.ok(got.includes(want), want);
  }
});

test('URL domain names in project links do not match social-activity queries', () => {
  const got = ids('Latest GitHub updates');
  for (const proj of ['project-dlas', 'project-fieldshift', 'project-kormopath', 'project-kotha', 'project-shasthogrid', 'project-proofa11y', 'project-diu-cyber-guard', 'project-agros', 'project-scopeledger']) {
    assert.equal(got.includes(proj), false, proj);
  }
});

test('concept study questions reach portfolio design concepts', () => {
  assert.equal(ids('What is Ledgerline?')[0], 'project-concepts');
});

test('robotics simulation question reaches Creative lab', () => {
  assert.ok(['creative-lab', 'lab-science'].includes(ids('Does he have a robotics inverse kinematics simulation?')[0]));
});

test('ATOMVERSE periodic table and orbital visualizer reaches Creative lab', () => {
  assert.ok(['creative-lab', 'lab-atomverse'].includes(ids('Tell me about ATOMVERSE and the 118 elements orbital visualizer')[0]));
});

test('PHENOMENA Bangladesh Living Atlas reaches Creative lab', () => {
  assert.ok(['creative-lab', 'lab-phenomena'].includes(ids('Tell me about PHENOMENA and the Bangladesh Living Atlas')[0]));
  assert.ok(['creative-lab', 'lab-phenomena'].includes(ids('What is the bangladesh atlas 64 districts experiment?')[0]));
});

test('Dhaka availability and creative lab queries reach their exact chunks', () => {
  assert.equal(ids('Is Razib available right now in Dhaka?')[0], 'availability');
  assert.equal(ids('Tell me about his Blender 64 district landmarks')[0], 'lab-phenomena');
});

test('project domain and subdomain queries reach project-domains chunk', () => {
  assert.ok(ids('Show project domains and subdomains').includes('project-domains'));
  assert.ok(ids('Which FinTech and AgriTech projects has he built?').includes('project-domains'));
  assert.ok(ids('কোন প্রজেক্ট কোন ডোমেইনে?').includes('project-domains'));
});

test('Bangla transliterated project names and follow-up scoping work cleanly', () => {
  assert.equal(ids('স্বাস্থ্যগ্রিড কোন ডোমেইনে?')[0], 'project-shasthogrid');
  assert.ok(ids('স্কোপলেজার এস্ক্রো কীভাবে কাজ করে?').includes('project-scopeledger'));
  const { buildRetrievalQuery, normalizeCacheKey } = require('../api/assistant');
  const hist = [
    { role: 'user', text: 'Tell me about DLAS' },
    { role: 'assistant', text: 'DLAS is a legal aid platform.' },
    { role: 'user', text: 'What is ScopeLedger OS?' },
    { role: 'assistant', text: 'ScopeLedger OS is an escrow platform.' }
  ];
  assert.equal(buildRetrievalQuery('What stack does it use?', hist), 'What stack does it use? What is ScopeLedger OS?');
  assert.equal(buildRetrievalQuery('Tell me about Agros', hist), 'Tell me about Agros');
  assert.equal(normalizeCacheKey('What is ShasthoGrid?! '), 'what is shasthogrid');
  assert.equal(normalizeCacheKey('কোন ডোমেইনে?।'), 'কোন ডোমেইনে');
});
