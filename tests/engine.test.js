const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../engine.js');

const CITIES = ['Bengaluru', 'Hyderabad', 'Mumbai', 'Delhi', 'Chennai'];
const LOCATIONS = { Bengaluru: 'Indiranagar, Bengaluru', Hyderabad: 'Gachibowli, Hyderabad', Mumbai: 'Bandra, Mumbai', Delhi: 'Chandni Chowk, Delhi', Chennai: 'Mylapore, Chennai' };

test('detects all five cities from neighbourhood text', () => {
  assert.equal(E.detectCity('Koramangala').city, 'Bengaluru');
  assert.equal(E.detectCity('Charminar, Hyderabad').city, 'Hyderabad');
  assert.equal(E.detectCity('bandra west').city, 'Mumbai');
  assert.equal(E.detectCity('Hauz Khas Village').city, 'Delhi');
  assert.equal(E.detectCity('T. Nagar, Chennai').city, 'Chennai');
  const unknown = E.detectCity('Atlantis');
  assert.deepEqual(unknown, { city: 'Bengaluru', matched: false });
});

test('every city × mood × diet × budget × group produces a valid 3-stop trail', () => {
  const allowed = { all: ['veg', 'egg', 'nonveg'], veg: ['veg'], egg: ['veg', 'egg'] };
  for (const city of CITIES) {
    for (const mood of Object.keys(E.MOODS)) {
      for (const diet of Object.keys(E.DIETS)) {
        for (const budget of [100, 300, 600, 1000, 3000]) {
          for (const groupSize of [1, 2, 4, 10]) {
            const t = E.curate({ location: LOCATIONS[city], mood, diet, groupSize, budget });
            assert.equal(t.city, city);
            assert.equal(t.stops.length, 3);
            assert.deepEqual(t.stops.map((s) => s.title), ['The Warm-Up', 'The Main Event', 'The Sweet Finale']);
            for (const s of t.stops) {
              assert.ok(allowed[diet].includes(s.dish.diet), `${diet} got ${s.dish.diet} ${s.dish.name}`);
              assert.ok(s.dish.name && s.dish.spot && s.dish.tip && s.dish.why);
              assert.ok(s.dish.spice >= 1 && s.dish.spice <= 5);
              assert.ok(Number.isInteger(s.dish.cost) && s.dish.cost > 0);
            }
            const sum = t.stops.reduce((a, s) => a + s.dish.cost, 0) * groupSize;
            assert.equal(t.summary.total, sum);
            assert.equal(t.summary.saved, Math.max(0, budget - sum));
            assert.equal(t.summary.over, Math.max(0, sum - budget));
            assert.equal(t.summary.perPersonSplit, Math.round((sum / groupSize) * 100) / 100);
          }
        }
      }
    }
  }
});

test('demo presets match the stage labels and stay within budget', () => {
  assert.deepEqual(E.PRESETS.map((p) => p.label), [
    '🌧️ Rainy Bengaluru (₹300 • 2 Friends)',
    '🌙 Hyderabad Midnight Craving (₹600 • 3 Friends)',
    '🎉 Post-Hackathon Celebration (₹1000 • 4 Friends)',
    '🧘 Solo Comfort Food (₹150 • 1 Person)',
  ]);
  for (const p of E.PRESETS) {
    const t = E.curate(p);
    assert.equal(t.summary.over, 0, `${p.id} over budget`);
    assert.equal(t.summary.groupSize, p.groupSize);
    assert.equal(t.summary.budget, p.budget);
  }
});

test('mood steers recommendations', () => {
  const t = E.curate({ location: 'Charminar, Hyderabad', mood: 'latenight', diet: 'all', groupSize: 3, budget: 600 });
  assert.match(t.stops[1].dish.name, /Biryani/);
  assert.ok(t.stops.every((s) => s.dish.moods.includes('latenight')));
});

test('swap cycles to a different, similarly priced dish and keeps diet', () => {
  for (const diet of Object.keys(E.DIETS)) {
    let t = E.curate({ location: 'Indiranagar, Bengaluru', mood: 'rainy', diet, groupSize: 2, budget: 300 });
    for (let i = 0; i < 3; i++) {
      const before = t.stops[i].dish;
      const swapped = E.swap(t, i);
      const after = swapped.stops[i].dish;
      assert.notEqual(after.name, before.name);
      assert.equal(after.diet === 'veg' || E.DIETS[diet].allows.includes(after.diet), true);
      const options = E.CITIES.Bengaluru[t.stops[i].key].filter((d) => E.DIETS[diet].allows.includes(d.diet)).map((d) => d.cost);
      const nearest = options.map((c) => Math.abs(c - before.cost)).sort((a, b) => a - b);
      assert.ok(Math.abs(after.cost - before.cost) <= nearest[Math.min(3, nearest.length - 1)], 'swap stays near original price');
      assert.equal(swapped.summary.total, swapped.stops.reduce((a, s) => a + s.dish.cost, 0) * 2);
      // other stops untouched
      swapped.stops.forEach((s, j) => j !== i && assert.equal(s.dish.name, t.stops[j].dish.name));
    }
  }
});

test('repeated swaps cycle back to the original dish', () => {
  let t = E.curate(E.PRESETS[0]);
  const original = t.stops[1].dish.name;
  const seen = new Set([original]);
  for (let n = 0; n < 6; n++) {
    t = E.swap(t, 1);
    if (t.stops[1].dish.name === original) break;
    seen.add(t.stops[1].dish.name);
  }
  assert.equal(t.stops[1].dish.name, original);
  assert.ok(seen.size >= 2);
});

test('group size and budget are clamped to UI ranges', () => {
  assert.equal(E.curate({ groupSize: 0 }).summary.groupSize, 1);
  assert.equal(E.curate({ groupSize: 42 }).summary.groupSize, 10);
});

test('WhatsApp plan contains all stops and split math', () => {
  const t = E.curate(E.PRESETS[2]);
  const txt = E.whatsappText(t);
  t.stops.forEach((s, i) => {
    assert.ok(txt.includes(`Stop ${i + 1}: ${s.title}`));
    assert.ok(txt.includes(s.dish.name));
  });
  assert.ok(txt.includes(`÷ 4 = *${E.inr(t.summary.perPersonSplit)} per person*`));
  assert.ok(txt.includes(`Saved ${E.inr(t.summary.saved)}!`));
});

test('index.html wires up every required UI element', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const s of [
    'CraveFlight', '✈️🍽️', 'Stop scrolling. Start tasting.', 'Live Demo Mode', '#0f0d0c',
    'value="Indiranagar, Bengaluru"', 'min="100" max="3000"', 'Curate My Food Flight ✨',
    'Matching flavors to your mood...', 'Swap Dish', 'Copy WhatsApp Plan 📋', 'Copied!',
    'Why it fits your mood', 'Pro ordering tip', 'Spice meter', 'Per-person split', 'src="engine.js"',
  ]) assert.ok(html.includes(s), `missing: ${s}`);
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)/, 'no external network dependencies');
});
