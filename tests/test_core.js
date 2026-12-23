const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const ctx = { module: {}, TextEncoder };
vm.createContext(ctx); vm.runInContext(src, ctx);
const C = ctx.module.exports;
let pass = 0; const ok = (name) => { pass++; console.log('PASS', name); };

const S = { openTime: '10:00', closeTime: '00:00', slotLen: 30 };
// ---- Test 1: overlaps never happen (random, mixed durations, mixed slot lengths)
for (const slot of [30, 45]) {
  const s = Object.assign({}, S, { slotLen: slot });
  const durs = [15, 20, 30, 45, 60];
  for (let run = 0; run < 300; run++) {
    const appts = [];
    for (let i = 0; i < 80; i++) {
      const d = durs[Math.floor(Math.random() * durs.length)];
      const start = 600 + Math.floor(Math.random() * 168) * 5;
      if (C.checkBooking(appts, s, { date: '2026-12-22', start, duration: d }).ok)
        appts.push({ id: 'a' + i, date: '2026-12-22', start, duration: d, status: Math.random() < .5 ? 'booked' : 'done' });
    }
    for (let i = 0; i < appts.length; i++) for (let j = i + 1; j < appts.length; j++) {
      const a = appts[i], b = appts[j];
      assert(!(a.start < b.start + b.duration && b.start < a.start + a.duration), 'overlap found');
    }
    for (const a of appts) assert(a.start >= 600 && a.start + a.duration <= 1440);
    // every offered free start must be bookable
    for (const t of C.freeStarts(appts, s, '2026-12-22', 45)) assert(!C.findConflict(appts, '2026-12-22', t, 45));
  }
}
// explicit cases
const ap = [{ id: 'x', date: '2026-12-22', start: 600, duration: 45, status: 'booked' }];
assert.strictEqual(C.checkBooking(ap, S, { date: '2026-12-22', start: 630, duration: 30 }).reason, 'overlap'); // 10:30 inside 10:00-10:45
assert(C.checkBooking(ap, S, { date: '2026-12-22', start: 645, duration: 30 }).ok);                          // 10:45 OK
assert.strictEqual(C.checkBooking(ap, S, { date: '2026-12-22', start: 570, duration: 45 }).reason, 'hours');
assert.strictEqual(C.checkBooking(ap, S, { date: '2026-12-22', start: 1425, duration: 30 }).reason, 'hours'); // past midnight
assert(C.checkBooking(ap, S, { date: '2026-12-23', start: 630, duration: 30 }).ok);                          // other day
assert(C.checkBooking([{ ...ap[0], status: 'noshow' }], S, { date: '2026-12-22', start: 630, duration: 30 }).ok); // no-show frees
assert(C.checkBooking(ap, S, { date: '2026-12-22', start: 615, duration: 30, ignoreId: 'x' }).ok);           // postpone own slot
assert(C.freeStarts(ap, S, '2026-12-22', 30).includes(645));
ok('1. no overlapping appointments (different durations)');

// ---- Test 2: debt 10,000 with 4,000 repayment
const sp = C.splitPayment(10000, 'debt');
const sales = [{ id: 's1', date: '2026-12-22', customerId: 'c1', price: 10000, cash: sp.cash, debt: sp.debt, kind: 'hair' }];
assert.strictEqual(C.validateRepay(4000, C.customerDebt('c1', sales, [])), null);
assert.strictEqual(C.validateRepay(10001, 10000), 'exceeds');
assert.strictEqual(C.validateRepay(0, 10000), 'zero');
const payments = [{ id: 'p1', date: '2026-12-22', customerId: 'c1', amount: 4000 }];
const r = C.summarize('2026-12-22', '2026-12-22', { sales, payments, expenses: [] });
assert.strictEqual(r.cashIncome, 4000);
assert.strictEqual(r.newDebt, 10000);
assert.strictEqual(C.customerDebt('c1', sales, payments), 6000);
const led = C.ledger('c1', sales, payments);
assert.strictEqual(led[led.length - 1].balance, 6000);
// partial + expenses
const part = C.splitPayment(15000, 'part', 5000); assert.deepStrictEqual({ ...part }, { cash: 5000, debt: 10000 });
assert.strictEqual(C.splitPayment(15000, 'part', 15000).error, 'partial');
const r2 = C.summarize('2026-12-22', '2026-12-22', { sales: sales.concat([{ date: '2026-12-22', price: 7000, cash: 7000, debt: 0, kind: 'beard' }]), payments, expenses: [{ date: '2026-12-22', amount: 3000 }] });
assert.strictEqual(r2.cashIncome, 11000); assert.strictEqual(r2.net, 8000); assert.strictEqual(r2.hair, 1); assert.strictEqual(r2.beard, 1);
ok('2. 10,000 debt + 4,000 repay => cash 4,000, remaining 6,000');

// ---- Test 3: export -> import identical
const data = {
  customers: [{ id: 'c1', name: 'ئاراس', phone: '07501234567', createdAt: 1 }],
  appointments: [{ id: 'a1', date: '2026-12-22', start: 660, duration: 45, serviceId: 'both', serviceName: 'قژ و ڕیش', kind: 'both', customerId: 'c1', name: 'ئاراس', phone: '07501234567', note: 'تێبینی "x"\nline', status: 'done', calAdded: true, saleId: 's1', createdAt: 2 }],
  sales, payments: payments.map((p) => ({ ...p, ts: 5, note: '' })),
  expenses: [{ id: 'e1', ts: 3, date: '2026-12-20', amount: 25000, category: 'کارەبا', note: '' }]
};
const settings = { services: [{ id: 'hair', name: 'قژ', duration: 30, price: 10000, kind: 'hair' }], prices: [7000] };
const b1 = C.buildBackup(data, settings, '2026-12-22T10:00:00Z');
const parsed = JSON.parse(JSON.stringify(b1, null, 1));
const v = C.validateBackup(parsed);
assert(v.ok, JSON.stringify(v.errors)); assert.strictEqual(v.debt, 6000);
const b2 = C.buildBackup(parsed.data, parsed.settings, '2026-12-22T10:00:00Z');
assert.deepStrictEqual(JSON.parse(JSON.stringify(b2)), JSON.parse(JSON.stringify(b1)));
assert(!C.validateBackup({ app: 'other' }).ok);
assert(!C.validateBackup({ ...parsed, data: { ...parsed.data, sales: [{ id: 'z', date: '2026-12-22', price: 5, cash: 1, debt: 1 }] } }).ok);
ok('3. export -> import gives identical data');

// ---- extras
assert.strictEqual(C.normPhone('07501234567'), '9647501234567');
assert.strictEqual(C.normPhone('٠٧٥٠١٢٣٤٥٦٧'), '9647501234567');
assert.strictEqual(C.normPhone('+964 750 123 4567'), '9647501234567');
assert.strictEqual(C.normPhone('009647501234567'), '9647501234567');
assert.strictEqual(C.fmt(10000), '10,000');
assert.strictEqual(C.weekStartKey('2026-12-22'), '2026-12-19'); // Tue -> Sat
assert.strictEqual(C.weekStartKey('2026-12-19'), '2026-12-19');
assert.strictEqual(C.fillTemplate('سڵاو {ناو} {کات}', { 'ناو': 'ئاراس', 'کات': '2:00' }), 'سڵاو ئاراس 2:00');
const ics = C.buildICS({ uid: 'u', start: new Date(2026, 11, 22, 14, 30), end: new Date(2026, 11, 22, 15, 0), stamp: new Date(), alarmMin: 30, title: 'ئاراس, قژ', desc: 'x' });
assert(ics.includes('DTSTART:20261222T143000') && ics.includes('TRIGGER:-PT30M') && ics.includes('BEGIN:VALARM'));
assert(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
const late = C.displayStatus({ date: '2026-12-22', start: 600, status: 'booked' }, new Date(2026, 11, 22, 10, 10).getTime(), 10);
assert.strictEqual(late, 'late');
assert.strictEqual(C.displayStatus({ date: '2026-12-22', start: 600, status: 'booked' }, new Date(2026, 11, 22, 10, 9).getTime(), 10), 'booked');
const S2 = { openTime: '16:00', closeTime: '02:00', slotLen: 30 };
assert.strictEqual(C.inputTimeToStart('01:00', S2), 1500);
assert.strictEqual(C.businessDay(new Date(2026, 11, 23, 1, 0), S2), '2026-12-22');
ok('extras: phone, format, week start, template, ics, late, after-midnight');
// ---- PIN hashing fallback must equal real SHA-256
const nodeCrypto = require('crypto');
for (const t of ['', 'abc', 'rawa-fades|00ff|1234', 'سڵاو ✂️', 'x'.repeat(55), 'y'.repeat(56), 'z'.repeat(64), 'q'.repeat(200)])
  assert.strictEqual(C.sha256Hex(t), nodeCrypto.createHash('sha256').update(t).digest('hex'));
ok('pin: SHA-256 fallback matches node crypto');
console.log(pass + ' groups passed');
