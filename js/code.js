/*
 * The code itself: builds it, draws it, and reads it back to prove that it works.
 */
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('../vendor/qrcode.js') : root.qrcode, node ? require('../vendor/jsQR.js') : root.jsQR);
    if (node) module.exports = api;
    else root.Code = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (qrcode, jsQR) {
    'use strict';

    const MARGIN = 4; // Blank modules around the code. The standard requires them, and scanners rely on them.
    const LEVELS = ['L', 'M', 'Q', 'H'];

    const reader = jsQR.default || jsQR;
    qrcode.stringToBytes = (text) => Array.from(new TextEncoder().encode(text));

    const modeFor = (text) => (/^\d+$/.test(text) ? 'Numeric' : /^[0-9A-Z $%*+\-./:]+$/.test(text) ? 'Alphanumeric' : 'Byte');

    function attempt(text, version, level) {
        try {
            const code = qrcode(version, level);
            code.addData(text, modeFor(text));
            code.make();
            return code;
        } catch {
            return null; // Too much text for this version and level.
        }
    }

    /*
     * Returns { modules, size, level, isDark(row, column) }, or null when the text is too long.
     * size counts the margin. The level is raised when it costs nothing: same size, more damage tolerated.
     */
    function build(text, minimum = 'M') {
        let code = attempt(text, 0, minimum);
        if (!code) return null;
        const modules = code.getModuleCount();
        const version = (modules - 17) / 4;
        let level = minimum;
        for (const higher of LEVELS.slice(LEVELS.indexOf(minimum) + 1)) {
            const better = attempt(text, version, higher);
            if (!better) break;
            code = better;
            level = higher;
        }
        return { modules, size: modules + 2 * MARGIN, level, isDark: (row, column) => code.isDark(row, column) };
    }

    /* Calls draw(column, row, length) for each horizontal run of dark modules, margin included. */
    function eachRun(code, draw) {
        for (let row = 0; row < code.modules; row++) {
            for (let column = 0; column < code.modules; column++) {
                if (!code.isDark(row, column)) continue;
                const start = column;
                while (column + 1 < code.modules && code.isDark(row, column + 1)) column++;
                draw(start + MARGIN, row + MARGIN, column - start + 1);
            }
        }
    }

    function pathOf(code) {
        let path = '';
        eachRun(code, (x, y, length) => { path += `M${x} ${y}h${length}v1h-${length}z`; });
        return path;
    }

    /* A real SVG, whose width in centimetres is the printed width. */
    function toSvg(code, { dark, light, centimetres }) {
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${centimetres}cm" height="${centimetres}cm" viewBox="0 0 ${code.size} ${code.size}" shape-rendering="crispEdges">`
            + `<rect width="${code.size}" height="${code.size}" fill="${light}"/><path d="${pathOf(code)}" fill="${dark}"/></svg>\n`;
    }

    /* Whole pixels per module, so edges stay sharp. What's left over widens the margin. */
    function layout(code, width) {
        const scale = Math.max(1, Math.floor(width / code.size));
        const total = Math.max(width, code.size);
        return { scale, total, offset: Math.floor((total - scale * code.size) / 2) };
    }

    function drawOn(canvas, code, { dark, light, width }) {
        const { scale, total, offset } = layout(code, width);
        canvas.width = total;
        canvas.height = total;
        const pen = canvas.getContext('2d');
        pen.fillStyle = light;
        pen.fillRect(0, 0, total, total);
        pen.fillStyle = dark;
        eachRun(code, (x, y, length) => pen.fillRect(offset + x * scale, offset + y * scale, length * scale, scale));
    }

    const channels = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

    function toPixels(code, { dark, light, width }) {
        const { scale, total, offset } = layout(code, width);
        const [front, back] = [channels(dark), channels(light)];
        const data = new Uint8ClampedArray(total * total * 4);
        for (let i = 0; i < data.length; i += 4) { data[i] = back[0]; data[i + 1] = back[1]; data[i + 2] = back[2]; data[i + 3] = 255; }
        eachRun(code, (x, y, length) => {
            for (let row = offset + y * scale; row < offset + (y + 1) * scale; row++) {
                for (let column = offset + x * scale; column < offset + (x + length) * scale; column++) {
                    data.set(front, (row * total + column) * 4);
                }
            }
        });
        return { data, width: total };
    }

    /* True when a scanner gets exactly the same text back. */
    function readsBack(code, text, colors) {
        return [4, 3, 6].some((scale) => {
            const { data, width } = toPixels(code, { ...colors, width: code.size * scale });
            const found = reader(data, width, width, { inversionAttempts: 'dontInvert' });
            return Boolean(found) && found.data === text;
        });
    }

    /* ---------- Colours ---------- */

    function luminance(color) {
        const [r, g, b] = channels(color).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    /* A warning about the colours, or null. Screens forgive a lot; cheap cameras and printers don't. */
    function colorProblem(dark, light) {
        const [front, back] = [luminance(dark), luminance(light)];
        if (front >= back) return 'The code must be darker than its background. Many phones can\u2019t read it the other way around.';
        const contrast = (back + 0.05) / (front + 0.05);
        return contrast < 4 ? 'These colours are too close. Use a darker code or a lighter background.' : null;
    }

    /* ---------- Printed size ---------- */

    /*
     * Rules of thumb. A code can be scanned from about ten times its width: that holds for a code of
     * ordinary density, 45 modules with its margin, and shrinks as modules get finer.
     * Under 0.4 mm per module, phones struggle and ink spreads.
     */
    const scanDistance = (code, centimetres) => (450 * centimetres) / code.size;
    const smallestWidth = (code) => Math.ceil(0.4 * code.size / 5) / 2; // In centimetres, by half steps.

    return { MARGIN, build, toSvg, pathOf, drawOn, toPixels, readsBack, colorProblem, scanDistance, smallestWidth };
});
