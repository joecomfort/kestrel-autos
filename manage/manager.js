// Kestrel Manager. Everything here needs the Manager PIN from the Settings tab.
let D = null, pin = store.get('pin', ''), note = null, sending = { body: '', key: '' }, show = { cars: 'sale', buyers: 'open', sales: 'open', all: {} };
const LISTINGS = ['On Sale', 'On The Way', 'In Repairs', 'Hidden', 'Returned To Owner'], METHODS = ['Bank Transfer', 'Cash', 'POS', 'Cheque'], BODIES = ['Saloon', 'SUV', 'Hatchback', 'Bus', 'Pickup', 'Coupe', 'Wagon'];
const VISITS = [['Viewing', 'See the car'], ['Test Drive', 'Test drive'], ['Mechanic Check', "Buyer's mechanic"], ['Video Call', 'Video call']];
const COSTS = ['Shipping', 'Customs And Clearing', 'Repairs', 'Paint And Body', 'Tyres', 'Battery', 'Detailing', 'Papers', 'Transport', 'Other'], EXPENSES = ['Rent', 'Salaries', 'Adverts', 'Fuel', 'Security', 'Data And Airtime', 'Repairs To Lot', 'Fees And Permits', 'Other'];
const SOURCES = ['Walk-In', 'WhatsApp', 'Instagram', 'Jiji', 'Referral', 'TikTok', 'Facebook', 'Website', 'Other'], LOST = ['Price', 'Bought Elsewhere', 'Car Condition', 'No Reply From Us', 'Loan Refused', 'Not Serious', 'Other'];
const AREAS = ['Engine', 'Gearbox Check', 'AC', 'Suspension', 'Body And Paint', 'Electrics', 'Tyres And Brakes', 'Interior'];
const TICKS = [['Buyer ID Checked', "I checked the buyer's ID"], ['Receipt Given', 'I gave them a receipt'], ['Papers Given', 'I gave them the car papers'], ['Keys Given', 'I gave them all the keys'], ['Handover Signed', 'They signed for the car']];

// ---------- talking to the script ----------
async function load() { D = await api('manage', pin); $('name').textContent = D.name; }
/** The same tap on a bad network keeps its key, so nothing is saved twice. */
async function act(action, p, to) {
  const body = action + JSON.stringify(p);
  if (sending.body !== body) sending = { body, key: Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('') };
  let r;
  try { r = await api('manage', pin, action, p, sending.key); }
  catch (e) { if (/PIN/.test(e.message)) { askPin(e.message); } else if (e.refresh) { try { await load(); } catch (ignore) { /* keep what we have */ } } throw e; }
  sending = { body: '', key: '' }; D = r; note = r.done;
  const next = '#/' + (typeof to === 'function' ? to(r.done) : to === undefined ? location.hash.slice(2) : to);
  if (location.hash === next || (next === '#/' && !location.hash)) { render(); top0(); } else location.hash = next;
}
function top0() { scrollTo(0, 0); $('view').querySelector('h1')?.focus({ preventScroll: true }); }

// ---------- small pieces ----------
const byId = (list, id) => list.find(x => x.id === id);
const go = (label, to, main) => el('a', { className: main ? 'main' : 'other', href: '#/' + to, textContent: label });
const chat = (label, url, main) => el('a', { className: main ? 'main' : 'other', href: url, target: '_blank', rel: 'noopener', textContent: label });
/** A button that saves at once. With "sure", it asks for a second tap first. */
function tap(label, action, p, to, sure) {
  let armed = !sure;
  return el('button', { className: 'other', type: 'button', textContent: label, async onclick() {
    if (!armed) { armed = true; this.textContent = sure; setTimeout(() => { if (this.isConnected && !this.disabled) { armed = false; this.textContent = label; } }, 6000); return; }
    this.disabled = true; this.textContent = 'Saving…';
    try { await act(action, p, to); } catch (e) { this.disabled = false; armed = !sure; this.textContent = label; this.parentNode?.querySelector('.err')?.remove(); this.after(el('p', { className: 'err', attrs: { role: 'alert' }, style: 'flex-basis:100%;grid-column:1/-1;min-height:0;margin:0', textContent: e.message })); }
  } });
}
function page(title, ...kids) {
  const n = note; note = null;
  $('view').replaceChildren(el('div', { className: 'wrap page narrow' }, n && n.say ? el('div', { className: 'done', attrs: { role: 'status' } }, el('p', { textContent: n.say }), n.url ? chat(n.label, n.url, true) : null) : null, el('h1', { textContent: title, tabIndex: -1 }), kids));
  document.title = D ? title + ' | Kestrel Manager' : 'Kestrel Manager';
}
const line = (words, cls) => words ? el('p', { textContent: words, className: cls || '' }) : null;
const item = (title, to, lines, ...buttons) => el('div', { className: 'item' }, el('h3', {}, to ? el('a', { href: '#/' + to, textContent: title }) : title), lines.filter(Boolean).map(x => typeof x === 'string' ? line(x) : x), el('div', { className: 'pair' }, buttons));
const group = (title, list, key) => { if (!list.length) return null; const few = 4, open = show.all[key] || list.length <= few + 1; return el('section', {}, el('h2', {}, title + ' ', el('span', { className: 'count', textContent: list.length })), open ? list : list.slice(0, few), open ? null : el('button', { className: 'link', type: 'button', textContent: 'Show all ' + list.length, onclick() { show.all[key] = true; const y = scrollY; render(); scrollTo(0, y); } })); };
const choose = (label, options, value, props) => { const i = el('select', { className: 'in', ...props }, options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return el('option', { value: v, textContent: t, selected: String(v) === String(value ?? '') }); })); return [i, el('label', { className: 'f' }, label, i)]; };
const date = (label, value, props, hint) => { const f = field(label, { type: 'date', value: value !== '' && value !== undefined ? iso(value) : '', ...props }, hint); return [{ get value() { return f[0].value ? Date.parse(f[0].value) / 864e5 : ''; } }, f[1]]; };
const iso = d => new Date(d * 864e5).toISOString().slice(0, 10);
const tick = (label, on) => { const i = el('input', { type: 'checkbox', checked: !!on }); return [i, el('label', { className: 'tick' }, i, el('span', { textContent: label }))]; };
const segment = (name, options) => el('fieldset', { className: 'f', style: 'margin-top:18px' }, el('legend', { textContent: 'Show', className: 'small' }), el('div', { className: 'seg' }, options.map(([v, t]) => el('label', { className: 'pick' }, el('input', { type: 'radio', name, value: v, checked: show[name] === v, onchange() { show[name] = v; render(); $('view').querySelector('input[name=' + name + ']:checked').focus(); } }), el('span', { textContent: t })))));
const missing = what => page('Not here', line(what + ' is not in the Sheet any more.'), go('Go to Today', '', true));
const low = s => (String(s || '').charAt(0) + String(s || '').slice(1).toLowerCase()).replace(/\bvin\b/gi, 'VIN');
const nextDays = [[1, 'Tomorrow'], [3, 'In 3 days'], [7, 'In a week'], [30, 'In a month'], [0, 'No date']];
const carOptions = f => [['', 'Choose a car'], ...D.cars.filter(f).map(c => [c.id, c.name + ', ' + (c.colour || 'no colour').toLowerCase() + ', ' + naira(c.ask)])];

// ---------- Today ----------
function today() {
  const money = D.sales.flatMap(s => s.payments.filter(p => !p.seen).map(p => item(naira(p.amount) + ' from ' + s.name, 'sale/' + s.id, ['For the ' + s.carName + '. Look in your bank app first.'], tap('It is in my bank', 'paymentSeen', { id: p.id }), tap('It is not there', 'paymentNotThere', { id: p.id }, undefined, 'Tap again if it is not there'))));
  const now = nowMinute(), visits = D.visits.filter(v => v.status === 'Booked' && (v.start < (D.today + 2) * 1440 || /TAKEN|SAME TIME/.test(v.step))).map(visitItem);
  const buyers = D.buyers.filter(b => b.score > 0).sort((a, b) => b.score - a.score).map(buyerItem);
  const sales = D.sales.filter(s => /READY|LATE|REFUND|OWES|Expired|ADD/.test(s.stage) || s.check).map(s => item(s.name + ', ' + s.carName, 'sale/' + s.id, [line(saleLine(s), /READY/.test(s.stage) && !s.check ? 'good' : 'bad')], go('Open the sale', 'sale/' + s.id)));
  const owners = D.owners.filter(o => o.step === 'PAY THEM' || o.step === 'GET AGREEMENT SIGNED').map(o => item(o.name, 'owner/' + o.id, [o.step === 'PAY THEM' ? 'You owe them ' + naira(o.balance) + '.' : 'They have not signed your agreement yet.'], go('Open', 'owner/' + o.id)));
  const after = D.after.filter(a => a.todo).map(afterItem);
  const cars = D.cars.filter(c => !/Sold|Returned/.test(c.status) && (c.check || c.todo || (c.status === 'Available' && c.why))).map(c => item(c.name, 'car/' + c.id, [line(c.check ? low(c.check) : '', 'bad'), c.todo ? c.todo + (c.days !== '' ? '. ' + plural(c.days, 'day') + ' here.' : '') : '', !c.check && c.why ? 'Not on your website: ' + low(c.why) : ''], go('Open the car', 'car/' + c.id)));
  const list = [group('Check your bank', money, 'money'), group('Visits', visits, 'visits'), group('Buyers to message', buyers, 'buyers'), group('Sales to finish', sales, 'sales'), group('Car owners', owners, 'owners'), group('Past buyers', after, 'after'), group('Cars that need you', cars, 'cars')].filter(Boolean);
  page(say(D.today, { weekday: 'long', day: 'numeric', month: 'long' }), D.shopReady && D.bankReady ? null : el('div', { className: 'box2' }, el('h3', { textContent: 'Finish your settings' }), el('p', { textContent: 'In the Settings tab of your Sheet, add your ' + [D.shopReady ? '' : 'WhatsApp numbers', D.bankReady ? '' : 'bank details'].filter(Boolean).join(' and ') + '.' })),
    el('div', { className: 'actions' }, go('Add a buyer', 'new-buyer'), go('Add a car', 'new-car')), list.length ? list : line('Nothing is waiting for you. This is a good time to post a car.', ''));
}
const kind = t => (VISITS.find(v => v[0] === t) || [t, t])[1];
function visitItem(v) {
  const past = v.start < nowMinute(), taken = /TAKEN/.test(v.step);
  return item((past ? '' : Math.floor(v.start / 1440) === D.today ? 'Today, ' : Math.floor(v.start / 1440) === D.today + 1 ? 'Tomorrow, ' : '') + (Math.floor(v.start / 1440) - D.today in { 0: 1, 1: 1 } && !past ? clock(v.start) : when(v.start)), 'buyer/' + v.lead, [v.name + ', ' + v.carName + ' (' + kind(v.type).toLowerCase() + ')', line(taken ? 'This car now has a buyer. Tell them.' : /SAME TIME/.test(v.step) ? 'Two people are booked at the same time.' : past ? 'How did it go?' : v.offer ? 'Offer so far: ' + naira(v.offer) : '', taken || /SAME/.test(v.step) ? 'bad' : '')],
    past ? go('Say how it went', 'visit/' + v.id, true) : v.ok ? chat(taken ? 'Tell them' : 'Send a reminder', v.chat, true) : null, past ? null : go('Change', 'visit/' + v.id));
}
const STEPS = { 'NEVER REPLIED': 'No one has replied to them yet', 'CONFIRM VISIT': 'Booked a visit online. Confirm it', 'CALL TODAY': 'You planned to call them today', 'NEW MATCH': 'You now have a car that fits', 'GONE QUIET': 'You have not spoken for some days' };
function buyerItem(b) {
  const c = byId(D.cars, b.step === 'CONFIRM VISIT' ? b.asked : b.best);
  return item(b.name, 'buyer/' + b.id, [line(STEPS[b.step] || '', b.step === 'NEVER REPLIED' ? 'bad' : ''), c ? c.name + ', ' + naira(c.ask) : 'No car fits them yet'], chat('Message', b.chat, true), tap('I sent it', 'contacted', { id: b.id, next: D.today + 3 }));
}
const AFTER = { 'SAY THANK YOU': 'Thank them and ask for a review', 'PAPERS EXPIRE SOON': 'Their papers expire soon', 'SERVICE REMINDER': 'Time to service the car', 'OFFER A TRADE-IN': 'Offer to swap their car for a newer one' };
const afterItem = a => item(a.name, 'sale/' + a.sale, [AFTER[a.step] + '.', a.car + ', sold ' + day(a.delivered)], chat('Message', a.chat, true), tap('I sent it', 'afterSent', { sale: a.sale, step: a.step }));
function saleLine(s) {
  if (s.check) return low(s.check) + '.';
  return { 'READY TO HAND OVER': 'Fully paid. Ready to hand over.', 'BALANCE IS LATE': naira(s.balance) + ' is late. It was due ' + day(s.due) + '.', 'OWES YOU': 'Has the car but still owes ' + naira(s.balance) + '.', 'REFUND DUE': 'Send ' + naira(s.refund) + ' back to them.', Expired: 'The hold ended and no deposit came.', Reserved: naira(s.balance) + ' left to pay' + (s.due ? ' by ' + day(s.due) : '') + '.', 'Waiting For Deposit': 'On hold until ' + until(s.hold) + '.', Delivered: 'Handed over ' + day(s.delivered) + '.', Cancelled: 'Cancelled.', 'ADD THE PRICE': 'Add the price in the Sheet.' }[s.stage] || s.stage;
}

// ---------- Cars ----------
function cars() {
  const sets = { sale: c => /Available|Reserved|On Hold/.test(c.status), soon: c => /On The Way|In Repairs|Hidden/.test(c.status), gone: c => /Sold|Returned/.test(c.status) }, list = D.cars.filter(sets[show.cars]);
  if (show.cars === 'sale') list.sort((a, b) => (b.days || 0) - (a.days || 0)); else list.reverse();
  page('Cars', el('div', { className: 'actions' }, go('Add a car', 'new-car', true)), segment('cars', [['sale', 'For sale'], ['soon', 'Not ready'], ['gone', 'Sold']]),
    list.length ? el('ul', { className: 'lot' }, list.map(c => el('li', {}, el('a', { href: '#/car/' + c.id }, el('span', { className: 'pane', attrs: { 'aria-hidden': 'true' } }, show.cars === 'gone' ? 'Gone' : c.days === '' ? 'Soon' : [String(c.days), el('small', { textContent: c.days === 1 ? 'day' : 'days' })]), el('div', { className: 'where' }, el('h3', { textContent: c.name }), el('p', { className: 'cost', textContent: naira(c.ask) }), el('p', { className: c.check ? 'bad' : 'small', textContent: c.check ? low(c.check) : c.todo || (c.why && show.cars === 'sale' ? 'Not on your website: ' + low(c.why) : c.status === 'Available' ? 'On your website' : low(c.status)) })))))) : line('No cars here.'));
}
function carPage(id) {
  const c = byId(D.cars, id); if (!c) return missing('That car');
  const sale = byId(D.sales, c.sale), owner = byId(D.owners, c.owner), gone = /Sold|Returned/.test(c.status), free = /Available|On The Way/.test(c.status), link = D.site + '#/car/' + c.id;
  const post = [c.name + ' (' + c.condition + ')', [c.gearbox, c.km ? Number(c.km).toLocaleString('en-NG') + ' km' : '', c.colour].filter(Boolean).join(', '), 'Price: ' + naira(c.ask), 'See the full inspection report and book a visit: ' + link].join('\n');
  const wanting = D.buyers.filter(b => b.asked === c.id || b.best === c.id).filter(b => !/Bought|Lost/.test(b.stage));
  page(c.name, el('div', { style: 'max-width:260px;margin-top:14px' }, front(c, gone ? ['Gone'] : c.days === '' ? ['Soon'] : [String(c.days), c.days === 1 ? 'day here' : 'days here'])),
    c.photos.length ? el('a', { className: 'thumbs', href: '#/photos/' + c.id, attrs: { 'aria-label': 'See the ' + plural(c.photos.length, 'photo') } }, c.photos.slice(0, 4).map(p => thumb(p, ''))) : null,
    line(low(c.status) + (c.online ? '. On your website.' : c.why && !gone ? '. Not on your website: ' + low(c.why) + '.' : '.'), c.online ? 'good' : ''), c.check ? line(low(c.check) + '.', 'bad') : null, c.todo ? line('What to do: ' + low(c.todo) + '.', 'warn') : null,
    el('div', { className: 'actions' }, free ? go('Sell this car', 'sell/' + c.id, true) : sale ? go('Open the sale', 'sale/' + sale.id, true) : null, gone ? null : go('Book a visit', 'new-visit/' + c.id), go(c.photos.length ? 'Photos (' + c.photos.length + ')' : 'Add photos', 'photos/' + c.id), go('Change details', 'edit/' + c.id), go('Car Passport', 'passport/' + c.id), go('Add a cost', 'cost/' + c.id), c.online ? chat('Share on WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(post)) : null),
    c.online ? el('button', { className: 'link', type: 'button', textContent: 'Copy a post for Instagram or Jiji', async onclick() { try { await navigator.clipboard.writeText(post); this.textContent = 'Copied'; } catch (e) { this.textContent = 'Your browser did not allow copying'; } } }) : null,
    gone ? null : priceForm(c),
    el('h2', { textContent: 'Money' }), rows([['Asking price', naira(c.ask)], ['Lowest price', naira(c.low)], c.ownership === 'Ours' ? ['You bought it for', naira(c.bought)] : ['Owner', owner ? owner.name : 'Not chosen'], c.ownership === 'Ours' ? null : ['Owner gets', c.ownerDeal === 'Percent' ? 'Price less ' + c.percent + '%' : naira(c.ownerWants)], ['You spent on it', naira(c.spent)], c.ownerOwes ? ['Owner owes for costs', naira(c.ownerOwes)] : null, gone ? null : ['Profit at asking price', naira(c.profitAsk), c.profitAsk < 0 ? 'bad' : 'good'], gone ? null : ['Profit at lowest price', naira(c.profitLow), c.profitLow < 0 ? 'bad' : 'good'], c.again && !gone ? ['Cost to buy it again today', naira(c.again)] : null, c.waiting ? ['Cost of waiting so far', naira(c.waiting)] : null]),
    costList(c), wanting.length ? [el('h2', { textContent: 'Buyers for this car' }), wanting.map(b => item(b.name, 'buyer/' + b.id, [b.stage + (b.budget ? ', budget ' + naira(b.budget) : '')]))] : null,
    c.notes ? [el('h2', { textContent: 'Notes' }), line(c.notes)] : null);
}
/** Photos of one car. Each is saved as soon as it is sent, so a lost network never costs you the ones before it. */
const smaller = src => src.replace(/=w1200$/, '=w600'), fresh = {}; // fresh: photos just sent, shown from this phone until Google has them ready
let sendingPhotos = '';
addEventListener('beforeunload', e => { if (sendingPhotos) e.preventDefault(); });
const thumb = (p, alt) => el('img', { src: fresh[p.link] || smaller(p.src), alt, loading: 'lazy', onerror() { this.replaceWith(el('p', { className: 'nophoto', textContent: 'This photo does not open. Check that anyone with the link can see it.' })); } });
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); } catch (e) { throw new Error('"' + file.name + '" is not a photo this phone can open.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); // Drawing it again also drops the place it was taken
  return c.toDataURL('image/jpeg', .8);
}
const tapId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
async function photoCall(kind, c, p) {
  const key = tapId(), go = () => api('carPhoto', pin, kind, { id: c.id, ...p }, key);
  let r; try { r = await go(); } catch (e) { if (!/^No answer/.test(e.message)) throw e; await new Promise(ok => setTimeout(ok, 1500)); r = await go(); } // One quiet retry. The key stops a double save
  for (const x of new Set([c, byId(D.cars, c.id)])) if (x) { x.photo = r.photo; x.photos = r.photos; }
  return r;
}
function photosPage(id) {
  const c = byId(D.cars, id); if (!c) return missing('That car');
  const status = el('p', { className: 'small', attrs: { role: 'status' }, style: 'margin-top:12px' }), error = el('div', { className: 'err', attrs: { role: 'alert' } }), grid = el('ul', { className: 'photos' }), here = () => grid.isConnected;
  const pick = el('input', { type: 'file', accept: 'image/*', multiple: true, async onchange() {
    const files = Array.from(this.files), room = 12 - c.photos.length, bad = []; this.value = ''; if (!files.length || sendingPhotos) return;
    error.textContent = ''; pick.disabled = true; sendingPhotos = c.id; let saved = 0; if (files.length > room) bad.push('A car can have 12 photos, so ' + (files.length - room) + (files.length - room === 1 ? ' was' : ' were') + ' left out.');
    const list = files.slice(0, room);
    for (const [i, f] of list.entries()) {
      status.textContent = 'Saving photo ' + (i + 1) + ' of ' + list.length + '. Keep this page open.';
      try { const shot = await shrink(f), r = await photoCall('add', c, { data: shot.split(',')[1] }); fresh[r.photos.at(-1).link] = shot; saved++; draw(); }
      catch (e) { bad.push(e.message); if (/PIN|No answer|not in the Sheet/.test(e.message)) { if (list.length - i > 1) bad.push(plural(list.length - i, 'photo') + ' not saved. Choose them again.'); break; } }
    }
    sendingPhotos = ''; pick.disabled = false; status.textContent = saved ? plural(saved, 'photo') + ' saved.' + (c.online ? ' Buyers can see ' + (saved === 1 ? 'it' : 'them') + ' within a minute.' : '') : '';
    error.replaceChildren(...[...new Set(bad)].map(t => line(t))); draw(); if (!here() && location.hash === '#/car/' + c.id) render();
  } });
  const small = (label, kind, p, sure) => { let armed = !sure; return el('button', { className: 'other', type: 'button', textContent: label, disabled: !!sendingPhotos, async onclick() {
    if (!armed) { armed = true; this.textContent = sure; setTimeout(() => { if (this.isConnected && !this.disabled) { armed = false; this.textContent = label; } }, 6000); return; }
    grid.querySelectorAll('button').forEach(b => { b.disabled = true; }); this.textContent = 'Saving…'; error.textContent = '';
    try { await photoCall(kind, c, { link: p.link }); status.textContent = kind === 'main' ? 'That is now the main photo.' : 'Photo removed.'; } catch (e) { error.replaceChildren(line(e.message)); } draw();
  } }); };
  const top = line(c.name);
  const draw = () => { top.textContent = c.name + (c.photos.length ? '' : '. Buyers see a drawing until you add photos.'); add.hidden = c.photos.length >= 12; grid.replaceChildren(...c.photos.map((p, i) => el('li', {}, el('div', { className: 'shot' }, thumb(p, c.name + ', photo ' + (i + 1)), i ? null : el('b', { textContent: 'Main photo' })), el('div', { className: 'pair' }, i ? small('Make main', 'main', p) : null, small('Remove', 'remove', p, 'Tap again to remove'))))); };
  const add = el('label', { className: 'main pickphoto' }, pick, el('span', { textContent: 'Add photos' }));
  page('Photos', top, add, line('Take new photos or choose from your phone, up to 12. Start with the front corner, then the back, the inside, the dashboard and the engine.', 'small tips'), status, error, grid, go('Back to the car', 'car/' + c.id));
  if (sendingPhotos) { status.textContent = 'Photos are still being saved. This page will show them when you open it again.'; pick.disabled = true; }
  draw();
}
function priceForm(c) {
  const [ask, a] = amount('Asking price', c.ask, true), [least, b] = amount('Lowest price', c.low, true, '(only you see this)');
  return el('details', { style: 'margin-top:18px' }, el('summary', { textContent: 'Change the price' }), form('Save the price', () => act('saveCar', { id: c.id, ask: digits(ask.value), low: digits(least.value) }), a, b));
}
function costList(c) {
  const box = el('div', {});
  return el('details', { async ontoggle() {
    if (!this.open || box.dataset.done) return; box.dataset.done = 1; box.replaceChildren(line('Loading…'));
    try { const list = await api('carCosts', pin, c.id); box.replaceChildren(...(list.length ? list.map(x => item(naira(x.amount), '', [x.type + (x.details ? ': ' + x.details : ''), day(x.day) + (x.owner ? '. Owner pays this.' : '')], tap('Remove', 'removeCost', { id: x.id }, undefined, 'Tap again to remove'))) : [line('No costs yet.')])); }
    catch (e) { delete box.dataset.done; box.replaceChildren(line(e.message, 'err')); }
  } }, el('summary', { textContent: 'See each cost' }), box);
}
function carForm(id) {
  const c = id ? byId(D.cars, id) : { listing: 'On Sale', ownership: 'Ours', gearbox: 'Automatic', condition: 'Foreign Used', currency: 'NGN', rate: D.rate || '', arrived: D.today, show: 'Yes', ownerDeal: 'Fixed Amount' }; if (!c) return missing('That car');
  const trade = !id && location.hash.split('/')[2] ? byId(D.sales, location.hash.split('/')[2]) : null; if (trade) { c.condition = 'Nigerian Used'; c.buy = trade.tradeIn; }
  const [make, f1] = field('Make', { value: c.make || '', required: true, placeholder: 'Toyota', maxLength: 30 }), [model, f2] = field('Model', { value: c.model || '', required: true, placeholder: 'Corolla', maxLength: 40 }), [year, f3] = field('Year', { value: c.year || '', required: true, inputMode: 'numeric', maxLength: 4 });
  const [body, f4] = choose('Type of car', BODIES, c.body || 'Saloon'), [colour, f5] = field('Colour', { value: c.colour || '', maxLength: 20 }), [km, f6] = field('Mileage in km', { value: c.km || '', inputMode: 'numeric' }), [gear, f7] = choose('Gearbox', ['Automatic', 'Manual'], c.gearbox), [cond, f8] = choose('Condition', ['Foreign Used', 'Nigerian Used', 'Brand New'], c.condition);
  const [vin, f9] = field('VIN', { value: c.vin || '', maxLength: 20, autocapitalize: 'characters', spellcheck: false }, '(17 letters and numbers)'), [listing, f10] = choose('Where is it now?', LISTINGS.map(l => [l, l === 'On Sale' ? 'On my lot, for sale' : low(l)]), c.listing), [whose, f11] = choose('Whose car is it?', [['Ours', 'Ours'], ['For An Owner', 'I am selling it for someone']], c.ownership);
  const [cur, f12] = choose('Bought in', [['NGN', 'Naira'], ['USD', 'US dollars'], ['GBP', 'Pounds'], ['EUR', 'Euros'], ['CAD', 'Canadian dollars']], c.currency || 'NGN'), [buy, f13] = field('Buy price', { value: c.buy ? Number(c.buy).toLocaleString('en-NG') : '', inputMode: 'numeric', oninput() { const d = digits(this.value); this.value = d ? d.toLocaleString('en-NG') : ''; } }), [rate, f14] = field('Rate you paid', { value: c.rate || '', inputMode: 'decimal' }, '(naira for 1)');
  const [who, f15] = choose('Owner', [['', 'Choose the owner'], ...D.owners.map(o => [o.id, o.name])], c.owner), [deal, f16] = choose('Your deal with them', [['Fixed Amount', 'They want a fixed amount'], ['Percent', 'I take a percentage']], c.ownerDeal || 'Fixed Amount'), [wants, f17] = amount('Amount the owner wants', c.ownerWants), [pc, f18] = field('Your commission %', { value: c.percent || '', inputMode: 'decimal' }), [seen, f19] = tick("I have seen the owner's papers", c.ownerPapers === 'Yes'), [ends, f20] = date('Agreement ends', c.ends);
  const [arrived, f21] = date('Date it arrived', c.arrived), [ask, f22] = amount('Asking price', c.ask, true), [least, f23] = amount('Lowest price', c.low, true, '(only you see this)'), [photo, f24] = field('Photo links', { value: c.photo || '', rows: 3 }, '(it is easier to tap Add photos on the page of the car. Links go one on each line)'), [video, f25] = field('Video link', { value: c.video || '' }), [online, f26] = tick('Show it on my website', c.show === 'Yes'), [notes, f27] = field('Private notes', { value: c.notes || '', rows: 2, maxLength: 300 });
  const ours = el('div', {}, f12, f13, f14), theirs = el('div', {}, D.owners.length ? f15 : null, el('a', { href: '#/new-owner', className: 'link', textContent: 'Add a new owner first' }), f16, f17, f18, f19, f20);
  const fit = () => { const mine = whose.value === 'Ours'; ours.hidden = !mine; theirs.hidden = mine; f14.hidden = cur.value === 'NGN'; f17.hidden = deal.value === 'Percent'; f18.hidden = deal.value !== 'Percent'; f21.hidden = listing.value === 'On The Way'; };
  [whose, cur, deal, listing].forEach(x => { x.onchange = fit; }); fit();
  page(id ? 'Change the ' + c.name : trade ? 'Add the trade-in car' : 'Add a car', form(id ? 'Save the car' : 'Add the car', () => {
    const mine = whose.value === 'Ours', p = { make: make.value, model: model.value, year: digits(year.value), body: body.value, colour: colour.value, km: digits(km.value), gearbox: gear.value, condition: cond.value, vin: vin.value, listing: listing.value, ownership: whose.value, arrived: listing.value === 'On The Way' ? '' : arrived.value, ask: digits(ask.value), low: digits(least.value), ...(id && photo.value === (c.photo || '') ? {} : { photo: photo.value }), video: video.value, show: online.checked ? 'Yes' : 'No', notes: notes.value };
    Object.assign(p, mine ? { currency: cur.value, buy: digits(buy.value), rate: cur.value === 'NGN' ? '' : rate.value, owner: '', ownerDeal: '', ownerWants: '', percent: '', ownerPapers: '', ends: '' } : { owner: who.value, ownerDeal: deal.value, ownerWants: deal.value === 'Percent' ? '' : digits(wants.value), percent: deal.value === 'Percent' ? pc.value : '', ownerPapers: seen.checked ? 'Yes' : 'No', ends: ends.value, buy: '', currency: '', rate: '' });
    if (id) p.id = id; if (trade) p.tradeFor = trade.id;
    return act('saveCar', p, r => (id ? 'car/' : 'passport/') + r.car);
  }, f1, f2, el('div', { className: 'dated' }, f3, f5), f4, f7, f8, f6, f9, f10, f21, f11, ours, theirs, el('h2', { textContent: 'Price and photos' }), f22, f23, f24, f25, f26, f27));
}
function passportForm(id) {
  const c = byId(D.cars, id); if (!c) return missing('That car');
  const p = c.pass || { parts: {} }, parts = AREAS.map(a => [a, ...choose(a === 'Gearbox Check' ? 'Gearbox' : a === 'AC' ? 'AC' : low(a), [['', 'Not checked yet'], 'Good', 'Fair', 'Needs Work'].map(o => o === 'Needs Work' ? [o, 'Needs work'] : o), p.parts[a])]);
  const [customs, a1] = choose('Customs papers', [['', 'Choose'], ['Seen', 'I have seen them'], ['Not Seen', 'Not seen yet'], ['Not Needed', 'Not needed']], p.customs), [vin, a2] = choose('VIN check with customs', [['', 'Choose'], ['Passed', 'Passed'], ['Failed', 'Failed'], ['Not Done', 'Not done yet'], ['Not Needed', 'Not needed']], p.vin), [papers, a3] = choose('Ownership papers seen', [['', 'Choose'], 'Yes', 'No'], p.papers);
  const [crash, a4] = choose('Accident history', [['', 'Choose'], ['None Known', 'None known'], ['Repaired Minor', 'Small damage, repaired'], ['Repaired Major', 'Big damage, repaired'], ['Unknown', 'Unknown']], p.accident), [miles, a5] = choose('Mileage', [['', 'Choose'], ['Matches Records', 'Matches the records'], ['Not Confirmed', 'Not confirmed'], ['Does Not Match', 'Does not match']], p.mileage), [faults, a6] = field('Known faults', { value: p.faults || '', rows: 3, maxLength: 300, placeholder: 'None known' }, '(buyers see this. Write the truth)'), [by, a7] = field('Checked by', { value: p.by || '', maxLength: 40 }), [on, a8] = date('Checked on', p.on || D.today, { max: iso(D.today) });
  page('Car Passport', line(c.name + '. Buyers trust a car with a full report, even with faults in it.'), form('Save the Car Passport', () => act('savePassport', { id, customs: customs.value, vin: vin.value, papers: papers.value, accident: crash.value, mileage: miles.value, faults: faults.value || 'None known', by: by.value, on: on.value, parts: Object.fromEntries(parts.map(x => [x[0], x[1].value])) }, 'car/' + id), el('h2', { textContent: 'Papers' }), a1, a2, a3, el('h2', { textContent: 'What the mechanic found' }), el('div', { className: 'dated' }, parts.map(x => x[2])), a4, a5, a6, a7, a8));
}
function costForm(id) {
  const c = byId(D.cars, id); if (!c) return missing('That car');
  const [type, a] = choose('What was it for?', COSTS.map(x => [x, low(x)]), 'Repairs'), [sum, b] = amount('Amount', '', true), [details, d] = field('Details', { maxLength: 100, placeholder: 'New front shocks' }), [on, e] = date('Date', D.today, { max: iso(D.today) }), [owner, f] = tick('The owner will pay for this. Take it from their share', true);
  page('Add a cost', line(c.name), form('Save the cost', () => act('addCost', { car: id, type: type.value, amount: digits(sum.value), details: details.value, day: on.value, owner: c.ownership === 'For An Owner' && owner.checked }, 'car/' + id), a, b, d, e, c.ownership === 'For An Owner' ? f : null));
}

// ---------- Buyers and visits ----------
function buyers() {
  const word = (show.find || '').toLowerCase(), sets = { open: b => !/Bought|Lost/.test(b.stage), bought: b => b.stage === 'Bought', lost: b => b.stage === 'Lost' };
  const find = el('input', { className: 'in', type: 'search', value: show.find || '', placeholder: 'Name or phone', attrs: { 'aria-label': 'Find a buyer by name or phone' }, oninput() { show.find = this.value; draw(); } }), box = el('div', {});
  const draw = () => { const w = (show.find || '').toLowerCase(), n = w.replace(/\D/g, '').replace(/^0/, ''), list = D.buyers.filter(b => w ? b.name.toLowerCase().includes(w) || (n.length > 3 && b.phone.includes(n)) : sets[show.buyers](b)).sort((a, b) => b.score - a.score || b.day - a.day); box.replaceChildren(...(list.length ? list.map(b => item(b.name, 'buyer/' + b.id, [line(b.stage + (b.step && b.step !== 'Waiting' ? '. ' + (STEPS[b.step] || b.step) + '.' : ''), b.step === 'NEVER REPLIED' ? 'bad' : ''), line([b.wants, b.budget ? 'budget ' + naira(b.budget) : ''].filter(Boolean).join(', ') || byId(D.cars, b.asked)?.name || '', 'small')])) : [line('No buyers here.')])); };
  page('Buyers', el('div', { className: 'actions' }, go('Add a buyer', 'new-buyer', true), go('All visits', 'visits')), el('div', { style: 'margin-top:14px' }, find), segment('buyers', [['open', 'Looking'], ['bought', 'Bought'], ['lost', 'Lost']]), box); draw();
}
function buyerPage(id) {
  const b = byId(D.buyers, id); if (!b) return missing('That buyer');
  const asked = byId(D.cars, b.asked), best = byId(D.cars, b.best), visits = D.visits.filter(v => v.lead === id), sales = D.sales.filter(s => s.lead === id), open = !/Bought|Lost/.test(b.stage);
  const [next, f1] = choose('When should they come back on your list?', nextDays, 3), [said, f2] = field('What did they say?', { maxLength: 200, rows: 2 }), [why, f3] = choose('Why did you lose them?', LOST.map(x => [x, low(x)]), 'Price');
  page(b.name, line(b.stage + (STEPS[b.step] ? '. ' + STEPS[b.step] + '.' : '.')), b.ok ? null : line('They asked you not to message them.', 'bad'),
    el('div', { className: 'actions' }, b.ok ? chat('Message', b.chat, true) : null, el('a', { className: 'other', href: 'tel:+' + b.phone, textContent: 'Call' }), open ? go('Book a visit', 'new-visit/' + (b.best || b.asked || '-') + '/' + id) : null, open && best ? go('Sell them a car', 'sell/' + best.id + '/' + id) : null),
    open ? el('details', { style: 'margin-top:18px', open: b.score > 0 }, el('summary', { textContent: 'I spoke to them' }), form('Save', () => act('contacted', { id, next: Number(next.value) ? D.today + Number(next.value) : '', note: said.value }), f2, f1)) : null,
    el('h2', { textContent: 'What they want' }), rows([['Asked about', asked ? asked.name : ''], ['Looking for', b.wants], ['Budget', b.budget ? naira(b.budget) : ''], ['Best car now', open ? best ? best.name + ', ' + naira(best.ask) : 'No car fits yet' : ''], ['Cars that fit', open ? String(b.matches) : ''], ['Came from', b.source], ['First asked', day(b.day)], ['Last contact', day(b.last)], ['Comes back on', day(b.next)], ['Handled by', b.by], ['Lost because of', b.lost]]),
    visits.length ? [el('h2', { textContent: 'Visits' }), visits.map(v => v.status === 'Booked' ? visitItem(v) : item(when(v.start), '', [v.carName, v.status + (v.offer ? ', offered ' + naira(v.offer) : '') + (v.feedback ? '. ' + v.feedback : '')]))] : null,
    sales.length ? [el('h2', { textContent: 'Sales' }), sales.map(s => item(s.carName, 'sale/' + s.id, [saleLine(s)]))] : null,
    b.notes ? [el('h2', { textContent: 'Notes' }), b.notes.split(' | ').map(n => line(n))] : null,
    open ? el('details', { style: 'margin-top:24px' }, el('summary', { textContent: 'They are not buying' }), form('Mark as lost', () => act('buyerStage', { id, stage: 'Lost', reason: why.value }, 'buyers'), f3)) : b.stage === 'Lost' ? tap('They are looking again', 'buyerStage', { id, stage: 'Talking' }) : null,
    b.ok ? tap('They asked me to stop messages', 'noMessages', { id }, undefined, 'Tap again to stop messages') : tap('They said messages are OK again', 'noMessages', { id, stop: false }));
}
const staffPick = (label, value) => choose(label, [['', 'No one'], ...D.staff.map(s => s.name)], value);
const whoFields = () => { const a = field('Name', { required: true, maxLength: 60 }), b = field('Phone number', { type: 'tel', required: true, placeholder: '0803 123 4567' }); return { name: a[0], phone: b[0], box: el('div', {}, a[1], b[1]) }; };
function buyerForm() {
  const w = whoFields(), [src, a] = choose('Where did they come from?', SOURCES, 'WhatsApp'), [car, b] = choose('Car they asked about', [['', 'No special car'], ...carOptions(c => !/Sold|Returned/.test(c.status)).slice(1)]), [make, c] = field('Make they want', { maxLength: 30, placeholder: 'Any' }), [model, d] = field('Model they want', { maxLength: 30, placeholder: 'Any' }), [body, e] = choose('Type of car', [['', 'Any'], ...BODIES]), [year, f] = field('Oldest year', { inputMode: 'numeric', maxLength: 4 }), [sum, g] = amount('Budget'), [by, h] = staffPick('Who looks after them?'), [notes, i] = field('Notes', { rows: 2, maxLength: 200 });
  page('Add a buyer', line('Fill in what they want, and I will tell you when a car fits.'), form('Add the buyer', () => act('addBuyer', { name: w.name.value, phone: w.phone.value, source: src.value, car: car.value, make: make.value, model: model.value, body: body.value, year: digits(year.value), budget: digits(sum.value), by: by.value, notes: notes.value }, r => 'buyer/' + r.buyer), w.box, a, b, c, d, e, f, g, h, i));
}
const localStart = () => { const t = Math.ceil((nowMinute() + 60) / 60) * 60; return new Date(t * 6e4).toISOString().slice(0, 16); };
const timeField = value => { const f = field('Day and time', { type: 'datetime-local', required: true, value: value ? new Date(value * 6e4).toISOString().slice(0, 16) : localStart() }); return [{ get value() { return Date.parse(f[0].value + 'Z') / 6e4; } }, f[1]]; };
const pickBuyer = lead => { const w = whoFields(), open = D.buyers.filter(b => !/Bought|Lost/.test(b.stage) || b.id === lead), [who, f] = choose('Buyer', [['', 'Someone new'], ...open.map(b => [b.id, b.name])], lead || ''); const fit = () => { w.box.hidden = !!who.value; w.name.required = w.phone.required = !who.value; }; who.onchange = fit; fit(); return { get value() { return who.value ? { lead: who.value } : { name: w.name.value, phone: w.phone.value }; }, box: [f, w.box] }; };
function newVisit(car, lead) {
  const [c, a] = choose('Car', carOptions(x => !/Sold|Returned/.test(x.status)), car, { required: true }), who = pickBuyer(lead), [start, b] = timeField(), [type, d] = choose('Kind of visit', VISITS), [staff, e] = staffPick('Who will meet them?');
  page('Book a visit', form('Book the visit', () => act('addVisit', { car: c.value, ...who.value, start: start.value, type: type.value, staff: staff.value }, 'visits'), a, who.box, b, d, e));
}
function visits() {
  const next = D.visits.filter(v => v.status === 'Booked'), past = D.visits.filter(v => v.status !== 'Booked').reverse();
  page('Visits', el('div', { className: 'actions' }, go('Book a visit', 'new-visit', true)), next.length ? next.map(visitItem) : line('No visits are booked.'), past.length ? [el('h2', { textContent: 'Last 14 days' }), past.map(v => item(v.name + ', ' + v.carName, 'buyer/' + v.lead, [when(v.start), (v.status === 'Done' ? 'Came' : v.status === 'No Show' ? 'Did not come' : 'Cancelled') + (v.offer ? ', offered ' + naira(v.offer) : '') + (v.feedback ? '. ' + v.feedback : '')]))] : null);
}
function visitPage(id) {
  const v = byId(D.visits, id); if (!v || v.status !== 'Booked') return missing('That open visit');
  const past = v.start < nowMinute(), [result, a] = choose('What happened?', [['Done', 'They came'], ['No Show', 'They did not come'], ['Cancelled', 'Cancelled']], 'Done'), [offer, b] = amount('Did they make an offer?', v.offer), [said, c] = field('What did they say?', { rows: 2, maxLength: 200 }), [start, d] = timeField(past ? 0 : v.start);
  const result_ = form('Save', () => act('visitResult', { id, result: result.value, offer: digits(offer.value), feedback: said.value }, 'buyer/' + v.lead), a, b, c);
  const move = form('Move the visit', () => act('moveVisit', { id, start: start.value }, 'visits'), d);
  page(v.name, line(v.carName + ', ' + kind(v.type).toLowerCase()), line(when(v.start)), past ? [el('h2', { textContent: 'How did it go?' }), result_, el('details', { style: 'margin-top:24px' }, el('summary', { textContent: 'Change the time' }), move)] : [el('h2', { textContent: 'Change the time' }), move, el('details', { style: 'margin-top:24px' }, el('summary', { textContent: 'Close this visit' }), result_)]);
}

// ---------- Sales, deposits and receipts ----------
function sales() {
  const sets = { open: s => !/Delivered|Cancelled/.test(s.stage), done: s => s.stage === 'Delivered', off: s => s.stage === 'Cancelled' }, list = D.sales.filter(sets[show.sales]).reverse();
  page('Sales', el('div', { className: 'actions' }, go('Start a sale', 'sell', true)), segment('sales', [['open', 'Open'], ['done', 'Handed over'], ['off', 'Cancelled']]), list.length ? list.map(s => item(s.carName, 'sale/' + s.id, [s.name + ', ' + naira(s.price), line(saleLine(s), s.check || /LATE|OWES|REFUND|Expired/.test(s.stage) ? 'bad' : /READY/.test(s.stage) ? 'good' : 'small')])) : line('No sales here.'));
}
function sellPage(car, lead) {
  const [c, a] = choose('Car', carOptions(x => /Available|On The Way/.test(x.status)), car, { required: true }), who = pickBuyer(lead), [price, b] = amount('Agreed price', '', true), low_ = tick('I agree to sell below my lowest price'), [company, e] = tick('The buyer is a company'), [hold, f] = date('Hold the car until', D.today + 2, { required: true, min: iso(D.today) }, '(for the deposit)'), [due, g] = date('Balance due', D.today + 7, { required: true, min: iso(D.today) });
  const [trade, h] = amount('Value of their car', '', false, '(only if they are swapping)'), [by, i] = staffPick('Sold by'), [comm, j] = amount('Staff commission'), [agent, k] = field('Agent name', { maxLength: 60 }), [fee, l] = amount('Agent fee'), tell = el('p', { style: 'margin-top:10px;font-weight:600' });
  const fit = () => { const x = byId(D.cars, c.value), n = digits(price.value) || 0; low_[1].hidden = !(x && n && n < x.low); tell.textContent = !x ? '' : n ? 'Your profit at this price: about ' + naira(x.ownership === 'For An Owner' && x.ownerDeal === 'Percent' ? n * x.percent / 100 - x.spent : x.profitAsk - x.ask + n) + ', before commission.' : 'You ask ' + naira(x.ask) + '. Your lowest is ' + naira(x.low) + '.'; };
  c.addEventListener('change', fit); price.addEventListener('input', fit); fit();
  page('Start a sale', line('This holds the car and makes a private page where the buyer pays and gets receipts.'), form('Hold the car', () => act('startSale', { car: c.value, ...who.value, price: digits(price.value), below: low_[0].checked, company: company.checked, hold: hold.value, due: due.value, tradeIn: digits(trade.value), by: by.value, commission: digits(comm.value), agent: agent.value, fee: digits(fee.value) }, r => 'sale/' + r.sale), a, who.box, b, tell, low_[1], el('div', { className: 'dated' }, f, g), e, h, el('details', { style: 'margin-top:18px' }, el('summary', { textContent: 'Staff and agent commission' }), i, j, k, l)));
}
function salePage(id) {
  const s = byId(D.sales, id); if (!s) return missing('That sale');
  const open = !/Delivered|Cancelled|REFUND|OWES/.test(s.stage), owes = s.balance > 0 && s.stage !== 'Cancelled' && s.stage !== 'REFUND DUE';
  const [back, r1] = amount('How much will you send back?', s.paid), [hold, h1] = date('Hold the car until', D.today + 2, { min: iso(D.today) }), [due, h2] = date('Balance due', Math.max(s.due || 0, D.today + 2), { min: iso(D.today) });
  page(s.carName, line(s.name + (s.type === 'Company' ? ' (company)' : '')), line(saleLine(s), s.check || /LATE|OWES|REFUND|Expired/.test(s.stage) ? 'bad' : 'good'),
    s.payments.filter(p => !p.seen).map(p => el('div', { className: 'box2' }, el('h3', { textContent: 'They say they sent ' + naira(p.amount) }), line('Look in your bank app first. A picture of a transfer is not proof.'), el('div', { className: 'pair' }, tap('It is in my bank', 'paymentSeen', { id: p.id }), tap('It is not there', 'paymentNotThere', { id: p.id }, undefined, 'Tap again if it is not there')))),
    el('div', { className: 'actions' }, s.stage === 'READY TO HAND OVER' ? go('Hand over the car', 'handover/' + id, true) : owes ? go('Record a payment', 'pay/' + id, true) : s.stage === 'REFUND DUE' ? go('Record the refund', 'pay/' + id, true) : null, s.stage === 'REFUND DUE' || s.stage === 'Cancelled' ? null : chat(s.stage === 'Waiting For Deposit' ? 'Send payment page' : owes ? 'Ask for the balance' : 'Send the receipt', s.chat), chat('See their page', s.link), go('See the car', 'car/' + s.car)),
    s.tradeIn && !s.tradeCar ? go('Add their trade-in car', 'new-car/' + id) : null,
    rows([['Price', naira(s.price)], s.tradeIn ? ['Less trade-in car', '- ' + naira(s.tradeIn)] : null, ['Paid', naira(s.paid)], ['Left to pay', naira(Math.max(0, s.balance)), s.balance > 0 ? 'bad' : 'good'], s.refund ? ['Refund to send', naira(s.refund), 'bad'] : null, ['Hold until', s.paid || !open ? '' : until(s.hold)], ['Balance due', day(s.due)], s.soldOn ? ['Profit it looks like', naira(s.looks)] : null, s.soldOn ? ['Real profit', naira(s.real), s.real < 0 ? 'bad' : 'good'] : null, ['Sold by', s.by], s.commission ? ['Staff commission', naira(s.commission) + (s.commissionPaid ? ', paid' : ', not paid')] : null, s.fee ? ['Agent', s.agent + ', ' + naira(s.fee)] : null, ['Sale number', s.id]]),
    s.payments.length ? [el('h2', { textContent: 'Payments' }), rows(s.payments.map(p => [day(p.day) + ', ' + (p.type === 'Refund' ? 'refund' : p.method.toLowerCase()) + (p.seen ? '' : ' (not checked)'), (p.type === 'Refund' ? '- ' : '') + naira(p.amount)]))] : null,
    s.commission && !s.commissionPaid && s.stage === 'Delivered' ? tap('I have paid the commission', 'commissionPaid', { sale: id }) : null,
    open && !/READY/.test(s.stage) ? el('details', { style: 'margin-top:24px' }, el('summary', { textContent: 'Give them more time' }), form('Save the dates', () => act('holdLonger', { sale: id, hold: s.paid ? '' : hold.value, due: due.value }), s.paid ? null : h1, h2)) : null,
    open ? el('details', {}, el('summary', { textContent: 'Cancel this sale' }), form('Cancel the sale', () => act('cancelSale', { sale: id, refund: digits(back.value) || 0 }), line('The car goes back on sale.'), s.paid ? r1 : null)) : null);
}
function payPage(id) {
  const s = byId(D.sales, id); if (!s) return missing('That sale'); const refund = s.stage === 'REFUND DUE';
  const [sum, a] = amount(refund ? 'Amount you sent back' : 'Amount', refund ? s.refund : s.paid ? s.balance : s.deposit, true), [how, b] = choose(refund ? 'How did you send it?' : 'How did they pay?', METHODS.map(m => [m, m === 'POS' ? m : low(m)]), 'Bank Transfer'), [on, c] = date('Date', D.today, { required: true, max: iso(D.today) });
  page(refund ? 'Record the refund' : 'Record a payment', line(s.name + ', ' + s.carName), refund ? null : line(naira(s.balance) + ' left to pay. Record money only after you see it in your bank or count it.'), form(refund ? 'Save the refund' : 'Save the payment', () => act('recordPayment', { sale: id, amount: digits(sum.value), method: how.value, day: on.value, refund }, 'sale/' + id), a, b, c));
}
function handoverPage(id) {
  const s = byId(D.sales, id); if (!s) return missing('That sale');
  const ticks = TICKS.map(([k, t]) => [k, ...tick(t, s.ticks.includes(k))]), [papers, a] = date('When do the car papers expire?', '', {}, '(I will remind them a month before)'), [ok, b] = tick('They agree to get messages from us after the sale', true), on = () => ticks.filter(t => t[1].checked).map(t => t[0]);
  page('Hand over the car', line(s.carName + ' to ' + s.name), line(saleLine(s), s.stage === 'READY TO HAND OVER' && !s.check ? 'good' : 'bad'), form('The car has left with the buyer', () => act('handOver', { sale: id, ticks: on(), finish: true, papers: papers.value, messages: ok.checked }, 'sale/' + id), ticks.map(t => t[2]), a, b), el('button', { className: 'link', type: 'button', textContent: 'Save the list and finish later', async onclick() { try { await act('handOver', { sale: id, ticks: on() }, 'sale/' + id); } catch (e) { this.textContent = e.message; } } }));
}

// ---------- More: owners, past buyers, money ----------
function more() {
  const m = D.month, real = m.cars + m.kept - m.spent;
  page('This month', line('Real profit so far', 'small'), el('p', { className: 'big ' + (real < 0 ? 'bad' : 'good'), textContent: naira(real) }),
    rows([['Cars sold', String(m.sold)], ['Profit it looks like', naira(m.looks)], ['Real profit on the cars', naira(m.cars)], m.kept ? ['Deposits kept', naira(m.kept)] : null, ['Rent, salaries and other costs', '- ' + naira(m.spent)], ['Your money in cars now', naira(m.tied)], ['Money sleeping on your lot', naira(m.sleeping), m.sleeping ? 'bad' : '']]),
    el('div', { className: 'actions' }, go('Add an expense', 'expense'), go('Car owners', 'owners'), go('Past buyers', 'past'), go('Visits', 'visits'), chat('Open my website', D.site)),
    Object.keys(m.byType).length ? [el('h2', { textContent: 'Where the money went' }), rows(Object.entries(m.byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => [low(k), naira(v)]))] : null,
    D.staff.some(s => s.owed) ? [el('h2', { textContent: 'Commission you owe staff' }), rows(D.staff.filter(s => s.owed).map(s => [s.name, naira(s.owed)]))] : null,
    el('button', { className: 'other', type: 'button', textContent: 'Lock this phone', onclick() { pin = ''; D = null; store.set('pin', ''); askPin(''); } }));
}
function expenseForm() {
  const [type, a] = choose('What was it for?', EXPENSES.map(x => [x, low(x)]), 'Fuel'), [sum, b] = amount('Amount', '', true), [details, c] = field('Details', { maxLength: 100 }), [on, d] = date('Date', D.today, { required: true, max: iso(D.today) });
  page('Add an expense', line('For costs of the business. Repairs on one car go on that car.'), form('Save the expense', () => act('addExpense', { type: type.value, amount: digits(sum.value), details: details.value, day: on.value }, 'more'), a, b, c, d));
}
const ownerLine = o => o.balance > 0 ? 'You owe them ' + naira(o.balance) + '.' : o.balance < 0 ? 'They owe you ' + naira(-o.balance) + '.' : o.signed ? 'Nothing to pay now.' : 'Agreement not signed yet.';
function owners() { page('Car owners', el('div', { className: 'actions' }, go('Add an owner', 'new-owner', true)), D.owners.length ? D.owners.map(o => item(o.name, 'owner/' + o.id, [line(ownerLine(o), o.balance > 0 ? 'bad' : ''), line(plural(o.withUs, 'car') + ' with you, ' + o.sold + ' sold', 'small')])) : line('No owners yet. Add one when you sell a car for someone.')); }
function ownerPage(id) {
  const o = byId(D.owners, id); if (!o) return missing('That owner'); const pays = D.payouts.filter(p => o.cars.some(c => c.id === p.car));
  page(o.name, line(ownerLine(o), o.balance > 0 ? 'bad' : ''), el('div', { className: 'actions' }, chat('Send their statement', o.chat, true), chat('See their statement', o.link), el('a', { className: 'other', href: 'tel:+' + o.phone, textContent: 'Call' }), go('Change details', 'new-owner/' + id)),
    rows([['Their share so far', naira(o.due)], ['Paid to them', naira(o.paid)], ['Left to pay', naira(o.balance), o.balance > 0 ? 'bad' : 'good'], ['Agreement', o.signed ? 'Signed' : 'Not signed']]),
    el('h2', { textContent: 'Their cars' }), o.cars.length ? o.cars.map(c => item(c.name, 'car/' + c.id, [c.status + (c.balance > 0 ? ', pay them ' + naira(c.balance) : '')], c.balance > 0 ? go('Record a payment to them', 'payout/' + c.id, true) : null)) : line('No cars yet.'),
    pays.length ? [el('h2', { textContent: 'Payments to them' }), pays.map(p => item(naira(p.amount), '', [day(p.day) + ', ' + p.carName], tap('Remove', 'removePayout', { id: p.id }, undefined, 'Tap again to remove')))] : null, o.notes ? [el('h2', { textContent: 'Notes' }), line(o.notes)] : null);
}
function ownerForm(id) {
  const o = id ? byId(D.owners, id) : {}; if (!o) return missing('That owner');
  const [name, a] = field('Name', { value: o.name || '', required: true, maxLength: 60 }), [phone, b] = field('Phone number', { type: 'tel', value: o.phone || '', required: true, placeholder: '0803 123 4567' }), [signed, c] = tick('They have signed our agreement', o.signed), [notes, d] = field('Notes', { value: o.notes || '', rows: 2, maxLength: 200 });
  page(id ? 'Change the owner' : 'Add an owner', form(id ? 'Save the owner' : 'Add the owner', () => act('addOwner', { id: id || '', name: name.value, phone: phone.value, signed: signed.checked, notes: notes.value }, r => 'owner/' + r.owner), a, b, c, d));
}
function payoutPage(car) {
  const o = D.owners.find(x => x.cars.some(c => c.id === car)), c = o && byId(o.cars, car); if (!c) return missing('That car');
  const [sum, a] = amount('Amount you sent', c.balance, true), [how, b] = choose('How did you pay?', METHODS.map(m => [m, m === 'POS' ? m : low(m)]), 'Bank Transfer'), [on, d] = date('Date', D.today, { required: true, max: iso(D.today) });
  page('Pay ' + o.name, line(c.name + '. You owe them ' + naira(c.balance) + '.'), line('Send the money from your bank app first, then record it here.'), form('Save the payment', () => act('payOwner', { car, amount: digits(sum.value), method: how.value, day: on.value }, 'owner/' + o.id), a, b, d));
}
function past() {
  const wait = D.after.filter(a => !a.todo).reverse();
  page('Past buyers', line('A past buyer who is happy sends you the next one.'), group('To message now', D.after.filter(a => a.todo).map(afterItem), 'past'), wait.length ? el('h2', { textContent: 'Nothing to send yet' }) : null, wait.map(afterCard), D.after.length ? null : line('No cars handed over yet.'));
}
function afterCard(a) {
  const [on, f] = date('Papers expire on', a.papers);
  return item(a.name, 'sale/' + a.sale, [a.car, line((a.ok ? '' : 'No messages. ') + (a.papers ? 'Papers expire ' + day(a.papers) : 'Papers date not added'), 'small')], el('details', { style: 'flex-basis:100%;min-height:0;padding:0' }, el('summary', { textContent: 'Change' }), form('Save the date', () => act('papersDate', { sale: a.sale, day: on.value }), f), a.ok ? tap('They asked me to stop messages', 'afterStop', { sale: a.sale }, undefined, 'Tap again to stop messages') : null));
}

// ---------- PIN and pages ----------
function askPin(message) {
  $('tabs').hidden = $('tools').hidden = true;
  const [box, a] = field('Manager PIN', { type: 'password', inputMode: 'numeric', autocomplete: 'current-password', required: true }, '(in the Settings tab of your Sheet)'), [keep, b] = tick('Keep me signed in on this phone', true);
  page('Kestrel Manager', message ? line(message, 'err') : null, form('Open', async () => { pin = box.value.trim(); await load(); if (keep.checked) store.set('pin', pin); shown(); }, a, b)); box.focus();
}
const PAGES = { cars, car: carPage, 'new-car': () => carForm(''), edit: carForm, passport: passportForm, photos: photosPage, cost: costForm, buyers, buyer: buyerPage, 'new-buyer': buyerForm, visits, visit: visitPage, 'new-visit': newVisit, sales, sell: sellPage, sale: salePage, pay: payPage, handover: handoverPage, more, expense: expenseForm, owners, owner: ownerPage, 'new-owner': ownerForm, payout: payoutPage, past };
const TAB = { '': 0, cars: 1, car: 1, 'new-car': 1, edit: 1, passport: 1, photos: 1, cost: 1, buyers: 2, buyer: 2, 'new-buyer': 2, visits: 2, visit: 2, 'new-visit': 2, sales: 3, sell: 3, sale: 3, pay: 3, handover: 3 };
function render() {
  let path = ''; try { path = decodeURIComponent(location.hash); } catch (ignore) { /* a broken link: show Today */ }
  const [, name = '', a, b] = path.split('/');
  document.querySelectorAll('.tabs a').forEach((t, i) => i === (TAB[name] ?? 4) ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
  if (Object.hasOwn(PAGES, name)) PAGES[name](a, b); else today();
}
function shown() { $('tabs').hidden = $('tools').hidden = false; render(); }
addEventListener('hashchange', async () => {
  if (!D) return;
  if (location.hash === '#/sync') { history.replaceState(null, '', '#/'); const t = $('tools').firstChild; t.textContent = 'Refreshing…'; try { await load(); } catch (e) { note = { say: e.message }; } t.textContent = 'Refresh'; }
  render(); top0();
});
// Fresh numbers when you come back to the page after a while, but never while you are typing
let left = 0; document.addEventListener('visibilitychange', async () => { if (document.hidden) { left = Date.now(); return; } if (!D || Date.now() - left < 12e4 || $('view').querySelector('form:not(details form),.pickphoto')) return; try { await load(); const y = scrollY; render(); scrollTo(0, y); } catch (ignore) { /* keep the last numbers */ } });
(async () => {
  if (!pin) return askPin('');
  $('view').replaceChildren(el('div', { className: 'wrap page narrow' }, el('p', { textContent: 'Opening your numbers…', attrs: { role: 'status' } })));
  try { await load(); shown(); } catch (e) { if (/PIN/.test(e.message)) { if (/Wrong/.test(e.message)) store.set('pin', ''); askPin(e.message); } else page('It did not open', line(e.message), el('button', { className: 'main', type: 'button', textContent: 'Try again', onclick: () => location.reload() })); }
})();
