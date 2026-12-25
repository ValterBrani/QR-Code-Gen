// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Payload = require('../js/payload.js');
const Code = require('../js/code.js');

const COLORS = { dark: '#000000', light: '#ffffff' };
const reads = (text, level) => {
    const code = Code.build(text, level);
    return Boolean(code) && Code.readsBack(code, text, COLORS);
};

/* ---------- The code ---------- */

test('accents, emoji and other alphabets read back exactly', () => {
    for (const text of ['Café à Québec', 'Šačić Žuč', '日本語', 'Привет', '🎄 25 déc.', 'https://example.com/été?q=1&b=2', '\u00e9'.repeat(50)]) {
        assert.ok(reads(text), text);
    }
});

test('every level and many lengths read back', () => {
    for (const level of ['L', 'M', 'Q', 'H']) {
        for (const length of [1, 2, 13, 14, 15, 26, 27, 42, 62, 84, 106, 134, 180, 230, 271, 367, 500, 800, 1200]) {
            const text = 'https://sacic.me/abcdefghijklmnopqrstuvwxyz-0123456789?'.repeat(30).slice(0, length);
            assert.ok(reads(text, level), `${level} ${length}`);
        }
    }
});

test('version 23, which jsQR misreads without our correction', () => {
    assert.equal(Code.build('a'.repeat(1080), 'L').modules, 109);
    assert.ok(reads('a'.repeat(1080), 'L'));
});

test('digits and capitals make smaller codes', () => {
    assert.ok(Code.build('1'.repeat(100)).modules < Code.build('a'.repeat(100)).modules);
    assert.ok(Code.build('A'.repeat(100)).modules < Code.build('a'.repeat(100)).modules);
    assert.ok(reads('0123456789') && reads('HTTPS://SACIC.ME/A-B'));
});

test('a text that is too long gives null, not an error', () => {
    assert.ok(Code.build('a'.repeat(2331), 'M'));
    assert.equal(Code.build('a'.repeat(2332), 'M'), null);
    assert.equal(Code.build('a'.repeat(3000), 'H'), null);
});

test('raises the error correction when it costs nothing', () => {
    const code = Code.build('hi', 'L');
    assert.equal(code.level, 'H');
    assert.equal(code.modules, 21);
});

test('the SVG is an SVG, with its margin and printed width', () => {
    const code = Code.build('https://sacic.me');
    const svg = Code.toSvg(code, { ...COLORS, centimetres: 4 });
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="4cm" height="4cm"/);
    assert.match(svg, new RegExp(`viewBox="0 0 ${code.modules + 8} ${code.modules + 8}"`));
    assert.match(svg, /<path d="M4 4h7/);
});

test('images keep whole pixels per module and the exact width asked for', () => {
    const code = Code.build('https://sacic.me');
    const { data, width } = Code.toPixels(code, { ...COLORS, width: 1000 });
    assert.equal(width, 1000);
    const scale = Math.floor(1000 / code.size);
    const first = data.findIndex((v, i) => i % 4 === 0 && v === 0) / 4;
    assert.ok(first % 1000 >= scale * 4);
});

test('warns about colours that scanners miss', () => {
    assert.equal(Code.colorProblem('#000000', '#ffffff'), null);
    assert.equal(Code.colorProblem('#1f5c4b', '#ffffff'), null);
    assert.match(Code.colorProblem('#ffe680', '#ffffff'), /too close/);
    assert.match(Code.colorProblem('#ffffff', '#000000'), /darker/);
    assert.match(Code.colorProblem('#777777', '#777777'), /darker/);
});

/* ---------- Wi-Fi ---------- */

const network = (changes) => Payload.wifi({ ssid: 'Maison', password: 'motdepasse', security: 'WPA', hidden: false, ...changes });

test('Wi-Fi networks', () => {
    assert.equal(network().text, 'WIFI:T:WPA;S:Maison;P:motdepasse;;');
    assert.equal(network({ hidden: true }).text, 'WIFI:T:WPA;S:Maison;P:motdepasse;H:true;;');
    assert.equal(network({ security: 'nopass' }).text, 'WIFI:T:nopass;S:Maison;;');
    assert.equal(network({ ssid: 'a;b,c:d"e\\f', password: 'p;a:s,s"w\\' }).text, 'WIFI:T:WPA;S:a\\;b\\,c\\:d\\"e\\\\f;P:p\\;a\\:s\\,s\\"w\\\\;;');
    assert.ok(reads(network({ ssid: 'Chez Šačić ☕' }).text));
});

test('Wi-Fi spaces are kept, and mentioned', () => {
    const spaced = network({ password: ' motdepasse ' });
    assert.match(spaced.text, /P: motdepasse ;/);
    assert.match(spaced.note, /space/);
    assert.equal(network().note, null);
});

test('Wi-Fi says what is missing', () => {
    assert.match(network({ ssid: '' }).missing, /network name/);
    assert.match(network({ password: '' }).missing, /password/);
    assert.match(network({ password: 'court' }).missing, /8 to 63/);
    assert.match(network({ ssid: 'é'.repeat(17) }).missing, /32/);
    assert.ok(network({ password: 'a'.repeat(63) }).text && network({ password: 'f'.repeat(64) }).text);
    assert.ok(network({ security: 'WEP', password: '12345' }).text);
});

/* ---------- Contacts ---------- */

const person = (changes) => Payload.contact({ firstName: 'Nedim', lastName: 'Šačić', organization: '', title: '', phone: '', email: '', website: '', ...changes });

test('contact cards', () => {
    assert.equal(person().text, 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Šačić;Nedim;;;\r\nFN:Nedim Šačić\r\nEND:VCARD');
    const full = person({ organization: 'Tremblay, Roy; Associés', title: 'Architecte', phone: '+1 418 555-0100', email: ' n@example.com ', website: 'sacic.me' }).text;
    assert.match(full, /\r\nORG:Tremblay\\, Roy\\; Associés\r\n/);
    assert.match(full, /\r\nTEL:\+1 418 555-0100\r\nEMAIL:n@example\.com\r\nURL:https:\/\/sacic\.me\r\n/);
    assert.ok(reads(full));
});

test('a contact needs a name or an organization, not both names', () => {
    assert.match(person({ lastName: '' }).text, /FN:Nedim\r\n/);
    assert.match(person({ firstName: '', lastName: '', organization: 'Atelier' }).text, /FN:Atelier\r\n/);
    assert.match(person({ firstName: ' ', lastName: '' }).missing, /name/);
});

test('a line break cannot add a field to a contact', () => {
    assert.doesNotMatch(person({ organization: 'A\r\nTEL:911' }).text, /\r\nTEL/);
    assert.equal(person({ phone: '1\nEND:VCARD' }).text.match(/\r\nEND:VCARD/g).length, 1);
});

/* ---------- Links ---------- */

test('completes a link typed without https', () => {
    assert.equal(Payload.completeLink('example.com'), 'https://example.com');
    assert.equal(Payload.completeLink(' québec.ca/fr?a=1 '), 'https://québec.ca/fr?a=1');
    for (const text of ['https://example.com', 'nedim@example.com', 'Bonjour. Merci', 'v1.2', '3.14', 'mailto:a@b.co', 'fin.']) {
        assert.equal(Payload.completeLink(text), null, text);
    }
    assert.match(Payload.plain('  ').missing, /Enter/);
});
