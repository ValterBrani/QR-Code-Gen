/*
 * What goes inside the code: plain text, a Wi-Fi network or a contact card.
 * Each function returns { text } when the code can be made, or { missing } with what to enter first.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Payload = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const bytes = (text) => new TextEncoder().encode(text).length;

    function plain(value) {
        const text = value.trim();
        return text ? { text } : { missing: 'Enter a link or some text.' };
    }

    /* "example.com" opens as a search on many phones. Returns the full link, or null when there is nothing to fix. */
    function completeLink(value) {
        const text = value.trim();
        return /^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}{2,}(?::\d+)?(?:[/?#]\S*)?$/iu.test(text) ? `https://${text}` : null;
    }

    /* The name and password are used exactly as typed: a space at the end is part of them. */
    function wifi({ ssid, password, security, hidden }) {
        const escape = (value) => value.replace(/([\\;,:"])/g, '\\$1');
        if (!ssid) return { missing: 'Enter the network name.' };
        if (bytes(ssid) > 32) return { missing: 'A network name has 32 characters at most. Accented letters count for two.' };
        const open = security === 'nopass';
        if (!open && !password) return { missing: 'Enter the password, or choose \u201cNone\u201d for the security.' };
        if (security === 'WPA' && !/^[0-9a-f]{64}$/i.test(password) && (password.length < 8 || bytes(password) > 63)) {
            return { missing: 'A WPA password has 8 to 63 characters.' };
        }
        const note = [ssid, open ? '' : password].some((value) => /^\s|\s$/.test(value))
            ? 'The name or password starts or ends with a space. It is kept as typed.' : null;
        return { text: `WIFI:T:${security};S:${escape(ssid)};${open ? '' : `P:${escape(password)};`}${hidden ? 'H:true;' : ''};`, note };
    }

    /* vCard 3.0: the version that both iPhone and Android read. */
    function contact(fields) {
        const clean = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]));
        const { firstName, lastName, organization, title, phone, email, website } = clean;
        const escape = (value) => value.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\s*[\r\n]+\s*/g, '\\n');
        const fullName = [firstName, lastName].filter(Boolean).join(' ') || organization;
        if (!fullName) return { missing: 'Enter a name or an organization.' };
        const lines = [
            'BEGIN:VCARD',
            'VERSION:3.0',
            `N:${escape(lastName)};${escape(firstName)};;;`,
            `FN:${escape(fullName)}`,
        ];
        if (organization) lines.push(`ORG:${escape(organization)}`);
        if (title) lines.push(`TITLE:${escape(title)}`);
        if (phone) lines.push(`TEL:${phone.replace(/[\r\n]+/g, ' ')}`);
        if (email) lines.push(`EMAIL:${email.replace(/\s+/g, '')}`);
        if (website) lines.push(`URL:${completeLink(website) || website.replace(/\s+/g, '')}`);
        lines.push('END:VCARD');
        return { text: lines.join('\r\n') };
    }

    return { plain, completeLink, wifi, contact };
});
