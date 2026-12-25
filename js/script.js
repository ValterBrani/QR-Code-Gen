/* The page: reads the form, shows the code on the mat, exports it. The rest is in payload.js and code.js. */
(function () {
    'use strict';

    const { Payload, Code } = window;
    const $ = (id) => document.getElementById(id);
    const form = $('form');

    let current = null; // { text, code, name } when there is a code to export

    /* ---------- What to encode ---------- */

    const type = () => form.elements.type.value;

    function readForm() {
        if (type() === 'wifi') {
            return Payload.wifi({
                ssid: $('ssid').value,
                password: $('password').value,
                security: $('security').value,
                hidden: $('hidden-network').checked,
            });
        }
        if (type() === 'contact') {
            const names = ['firstName', 'lastName', 'organization', 'title', 'phone', 'email', 'website'];
            return Payload.contact(Object.fromEntries(names.map((name) => [name, $(name).value])));
        }
        return Payload.plain($('text').value);
    }

    // "qr-sacic-me", "qr-wifi-maison", "qr-nedim-sacic"
    function fileName() {
        const source = {
            plain: () => $('text').value.trim().replace(/^https?:\/\/(?:www\.)?/i, ''),
            wifi: () => `wifi ${$('ssid').value}`,
            contact: () => [$('firstName').value, $('lastName').value].join(' ').trim() || $('organization').value,
        }[type()]();
        const slug = source.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40).replace(/^-+|-+$/g, '');
        return slug ? `qr-${slug}` : 'qr-code';
    }

    /* ---------- Drawing ---------- */

    const colors = () => ({ dark: $('dark').value, light: $('light').value });
    const centimetres = () => Number($('width').value);
    const inCentimetres = (n) => `${n.toLocaleString('en', { maximumFractionDigits: 1 })} cm`;

    function say(tone, verdict, detail = '') {
        $('verdict').dataset.tone = tone;
        if ($('verdict').textContent !== verdict) $('verdict').textContent = verdict;
        $('detail').textContent = detail;
    }

    function drawSize() {
        const width = centimetres();
        $('width-value').textContent = inCentimetres(width);
        $('sticker').style.setProperty('--cm', `calc(var(--side) / ${width})`);

        // Whole centimetres, spaced out when they get too close to read.
        const step = width > 12 ? 5 : width > 7 ? 2 : 1;
        for (const [id, side] of [['ruler-top', 'left'], ['ruler-left', 'top']]) {
            const marks = [];
            for (let n = 0; n <= width; n += step) {
                const mark = document.createElement('span');
                mark.textContent = n;
                mark.style[side] = `${(n / width) * 100}%`;
                marks.push(mark);
            }
            $(id).replaceChildren(...marks);
        }

        if (!current) { $('distance').textContent = ''; return; }
        const smallest = Code.smallestWidth(current.code);
        if (width < smallest) {
            $('distance').textContent = `Too small for this much data. Print it at least ${inCentimetres(smallest)} wide.`;
        } else {
            const distance = Code.scanDistance(current.code, width);
            const rounded = distance < 100 ? `${Math.max(5, Math.round(distance / 5) * 5)} cm` : `${(distance / 100).toLocaleString('en', { maximumFractionDigits: 1 })} m`;
            $('distance').textContent = `Can be scanned from about ${rounded} away.`;
        }
        $('distance').classList.toggle('problem', width < smallest);
    }

    function draw() {
        const { text, missing, note } = readForm();
        const code = text ? Code.build(text, $('level').value) : null;
        current = code && { text, code, name: fileName() };

        $('link-hint').hidden = !Payload.completeLink($('text').value);
        $('password-field').hidden = $('security').value === 'nopass';
        $('content').textContent = text || 'Nothing yet.';
        for (const id of ['download', 'copy', 'print', 'format']) $(id).disabled = !current;
        $('code').toggleAttribute('hidden', !current);
        $('blank').toggleAttribute('hidden', Boolean(current));

        if (code) {
            const { dark, light } = colors();
            $('code').setAttribute('viewBox', `0 0 ${code.size} ${code.size}`);
            $('code-back').setAttribute('width', code.size);
            $('code-back').setAttribute('height', code.size);
            $('code-back').setAttribute('fill', light);
            $('code-front').setAttribute('d', Code.pathOf(code));
            $('code-front').setAttribute('fill', dark);
        }
        drawSize();

        if (missing) { say('', 'No code yet', missing); return; }
        if (!code) {
            const size = new TextEncoder().encode(text).length.toLocaleString('en');
            say('bad', 'Too long for a QR code', `This is ${size} bytes. Shorten the text, or choose a lower damage tolerance.`);
            return;
        }
        const problem = Code.colorProblem($('dark').value, $('light').value);
        if (!Code.readsBack(code, text, colors())) say('bad', 'The test scan failed', problem || 'Try other colours or a shorter text.');
        else if (problem) say('warn', 'Some phones will miss this code', problem);
        else say('good', 'Tested, it works', note || 'A scan gives back exactly what you entered.');
    }

    let timer;
    form.addEventListener('input', (event) => {
        if (event.target.id === 'width') { drawSize(); return; }
        clearTimeout(timer);
        timer = setTimeout(draw, current && current.code.modules > 100 ? 250 : 60);
    });
    form.addEventListener('submit', (event) => event.preventDefault());

    // Exports always use what is on the form now, even right after a keystroke.
    function latest() {
        clearTimeout(timer);
        draw();
        return current;
    }

    /* ---------- Form ---------- */

    for (const radio of form.elements.type) {
        radio.addEventListener('change', () => {
            for (const group of document.querySelectorAll('.fields')) group.hidden = group.dataset.type !== type();
        });
    }

    $('link-fix').addEventListener('click', () => {
        $('text').value = Payload.completeLink($('text').value);
        $('text').focus();
        draw();
    });

    $('password-show').addEventListener('click', () => {
        const shown = $('password').classList.toggle('masked') === false;
        $('password-show').textContent = shown ? 'Hide' : 'Show';
        $('password-show').setAttribute('aria-pressed', String(shown));
    });

    /* ---------- Export ---------- */

    const toBlob = (canvas, kind) => new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The browser could not make the image'))), kind, 0.95);
    });

    function drawImage(width) {
        const canvas = document.createElement('canvas');
        Code.drawOn(canvas, current.code, { ...colors(), width });
        return canvas;
    }

    // A short confirmation on the button itself.
    function confirmOn(button, message) {
        button.dataset.label = button.dataset.label || button.textContent;
        button.textContent = message;
        clearTimeout(button.timer);
        button.timer = setTimeout(() => { button.textContent = button.dataset.label; }, 1800);
    }

    $('download').addEventListener('click', async () => {
        if (!latest()) return;
        const [kind, width] = $('format').value.split('-');
        const blob = kind === 'svg'
            ? new Blob([Code.toSvg(current.code, { ...colors(), centimetres: centimetres() })], { type: 'image/svg+xml' })
            : await toBlob(drawImage(Number(width)), kind === 'jpg' ? 'image/jpeg' : 'image/png');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${current.name}.${kind}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    });

    $('copy').addEventListener('click', async () => {
        if (!latest()) return;
        try {
            // The promise goes inside ClipboardItem: Safari requires it.
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(drawImage(1200), 'image/png') })]);
            confirmOn($('copy'), 'Copied');
        } catch {
            confirmOn($('copy'), 'Copy blocked');
        }
    });

    $('print').addEventListener('click', () => { if (latest()) window.print(); });
    window.addEventListener('beforeprint', () => { $('sticker').style.setProperty('--printed', `${centimetres()}cm`); });

    // The browser can put old values back after a reload.
    for (const group of document.querySelectorAll('.fields')) group.hidden = group.dataset.type !== type();
    draw();
})();
