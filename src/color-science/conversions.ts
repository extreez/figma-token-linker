// ============================================================
// Color Space Conversions
// RGB (0-1) ↔ XYZ ↔ CIELAB
// ============================================================

export interface Lab {
    L: number;
    a: number;
    b: number;
}

/**
 * Convert Figma RGB (0-1 range) to CIELAB color space.
 * Required for CIEDE2000 color difference calculation.
 */
export function rgbToLab(r: number, g: number, b: number): Lab {
    // Step 1: Linear RGB (remove sRGB gamma)
    const linearR = srgbToLinear(r);
    const linearG = srgbToLinear(g);
    const linearB = srgbToLinear(b);

    // Step 2: RGB → XYZ (D65 illuminant)
    const x = linearR * 0.4124564 + linearG * 0.3575761 + linearB * 0.1804375;
    const y = linearR * 0.2126729 + linearG * 0.7151522 + linearB * 0.0721750;
    const z = linearR * 0.0193339 + linearG * 0.1191920 + linearB * 0.9503041;

    // Step 3: XYZ → Lab (D65 reference white)
    const xn = 0.95047;
    const yn = 1.00000;
    const zn = 1.08883;

    const fx = labF(x / xn);
    const fy = labF(y / yn);
    const fz = labF(z / zn);

    const L = 116 * fy - 16;
    const a = 500 * (fx - fy);
    const bLab = 200 * (fy - fz);

    return { L, a, b: bLab };
}

/**
 * sRGB companding — remove gamma correction
 */
function srgbToLinear(c: number): number {
    return c <= 0.04045
        ? c / 12.92
        : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * CIE Lab transfer function
 */
function labF(t: number): number {
    const delta = 6 / 29;
    return t > delta * delta * delta
        ? Math.cbrt(t)
        : t / (3 * delta * delta) + 4 / 29;
}
