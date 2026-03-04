// ============================================================
// CIEDE2000 (ΔE00) — Perceptual Color Difference
//
// Reference: "The CIEDE2000 Color-Difference Formula: Implementation Notes,
//             Supplementary Test Data, and Mathematical Observations"
//             Sharma, Wu, Dalal (2005)
//
// ΔE00 < 1.0  → Imperceptible difference
// ΔE00 < 2.0  → Barely perceptible
// ΔE00 < 3.5  → Noticeable, but acceptable
// ΔE00 < 5.0  → Clearly noticeable
// ΔE00 > 5.0  → Very different
// ============================================================

import { Lab } from './conversions';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/**
 * Calculate CIEDE2000 color difference between two Lab colors.
 * Returns ΔE00 — a perceptually uniform measure of color difference.
 */
export function deltaE00(lab1: Lab, lab2: Lab): number {
    const { L: L1, a: a1, b: b1 } = lab1;
    const { L: L2, a: a2, b: b2 } = lab2;

    // Step 1: Calculate C'ab and h'ab
    const C1 = Math.sqrt(a1 * a1 + b1 * b1);
    const C2 = Math.sqrt(a2 * a2 + b2 * b2);
    const Cab = (C1 + C2) / 2;

    const Cab7 = Math.pow(Cab, 7);
    const G = 0.5 * (1 - Math.sqrt(Cab7 / (Cab7 + Math.pow(25, 7))));

    const a1p = a1 * (1 + G);
    const a2p = a2 * (1 + G);

    const C1p = Math.sqrt(a1p * a1p + b1 * b1);
    const C2p = Math.sqrt(a2p * a2p + b2 * b2);

    const h1p = hueAngle(b1, a1p);
    const h2p = hueAngle(b2, a2p);

    // Step 2: Calculate ΔL', ΔC', ΔH'
    const dLp = L2 - L1;
    const dCp = C2p - C1p;

    let dhp: number;
    if (C1p * C2p === 0) {
        dhp = 0;
    } else if (Math.abs(h2p - h1p) <= 180) {
        dhp = h2p - h1p;
    } else if (h2p - h1p > 180) {
        dhp = h2p - h1p - 360;
    } else {
        dhp = h2p - h1p + 360;
    }

    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * RAD);

    // Step 3: Calculate CIEDE2000
    const Lp = (L1 + L2) / 2;
    const Cp = (C1p + C2p) / 2;

    let hp: number;
    if (C1p * C2p === 0) {
        hp = h1p + h2p;
    } else if (Math.abs(h1p - h2p) <= 180) {
        hp = (h1p + h2p) / 2;
    } else if (h1p + h2p < 360) {
        hp = (h1p + h2p + 360) / 2;
    } else {
        hp = (h1p + h2p - 360) / 2;
    }

    const T =
        1 -
        0.17 * Math.cos((hp - 30) * RAD) +
        0.24 * Math.cos(2 * hp * RAD) +
        0.32 * Math.cos((3 * hp + 6) * RAD) -
        0.20 * Math.cos((4 * hp - 63) * RAD);

    const SL = 1 + (0.015 * Math.pow(Lp - 50, 2)) / Math.sqrt(20 + Math.pow(Lp - 50, 2));
    const SC = 1 + 0.045 * Cp;
    const SH = 1 + 0.015 * Cp * T;

    const Cp7 = Math.pow(Cp, 7);
    const RT =
        -2 *
        Math.sqrt(Cp7 / (Cp7 + Math.pow(25, 7))) *
        Math.sin(60 * RAD * Math.exp(-Math.pow((hp - 275) / 25, 2)));

    const dE = Math.sqrt(
        Math.pow(dLp / SL, 2) +
        Math.pow(dCp / SC, 2) +
        Math.pow(dHp / SH, 2) +
        RT * (dCp / SC) * (dHp / SH)
    );

    return dE;
}

/**
 * Calculate hue angle in degrees [0, 360)
 */
function hueAngle(b: number, ap: number): number {
    if (b === 0 && ap === 0) return 0;
    let h = Math.atan2(b, ap) * DEG;
    if (h < 0) h += 360;
    return h;
}
