// ============================================================
// Color Matcher v3.3 — Finds closest COLOR variables using CIEDE2000
// with alpha-aware matching for opacity tokens
// ============================================================

import { VariableInfo, ColorValue, MatchCandidate, PluginSettings } from '../types/messages';
import { rgbToLab } from '../color-science/conversions';
import { deltaE00 } from '../color-science/delta-e';

/**
 * Find the closest color variables to a target color.
 * When forceOpacityMatch is ON and the target has alpha < 1.0,
 * applies the special near-1.0 zone rule to prefer alpha tokens.
 *
 * @param target - Target color (Figma RGB 0-1 range with alpha)
 * @param candidates - Available COLOR variables
 * @param settings - Plugin settings (for opacity toggle + range)
 * @param maxDeltaE - Maximum acceptable Delta E (default: 10)
 * @param topN - Number of top results to return (default: 3)
 * @returns Sorted array of match candidates (best first)
 */
export function matchColor(
    target: ColorValue,
    candidates: VariableInfo[],
    settings: PluginSettings,
    maxDeltaE: number = 10,
    topN: number = 3
): MatchCandidate[] {
    var targetAlpha = target.a != null ? target.a : 1;

    // Step 1: Find all color tokens that match RGB within Delta E threshold
    var targetLab = rgbToLab(target.r, target.g, target.b);
    var rgbMatches: Array<{ variable: VariableInfo; dE: number; alpha: number }> = [];

    for (var i = 0; i < candidates.length; i++) {
        var variable = candidates[i];
        if (variable.resolvedType !== 'COLOR') continue;

        var varColor = variable.value as ColorValue;
        var varLab = rgbToLab(varColor.r, varColor.g, varColor.b);
        var dE = deltaE00(targetLab, varLab);

        if (dE <= maxDeltaE) {
            rgbMatches.push({
                variable: variable,
                dE: dE,
                alpha: varColor.a != null ? varColor.a : 1,
            });
        }
    }

    // Step 2: If opacity toggle is ON and target has alpha < 1.0, apply special logic
    if (settings.forceOpacityMatch && targetAlpha < 1.0 && rgbMatches.length > 0) {
        return matchColorWithAlphaRule(target, rgbMatches, settings, topN);
    }

    // Step 3: Normal matching (with alpha penalty as before)
    return normalColorMatch(target, rgbMatches, topN);
}

/**
 * Normal color matching with alpha penalty.
 */
function normalColorMatch(
    target: ColorValue,
    rgbMatches: Array<{ variable: VariableInfo; dE: number; alpha: number }>,
    topN: number
): MatchCandidate[] {
    var targetAlpha = target.a != null ? target.a : 1;
    var results: MatchCandidate[] = [];

    for (var i = 0; i < rgbMatches.length; i++) {
        var m = rgbMatches[i];
        var alphaDiff = Math.abs(targetAlpha - m.alpha);
        var alphaPenalty = alphaDiff * 10;
        var totalDistance = m.dE + alphaPenalty;

        results.push({
            variable: m.variable,
            confidence: deltaEToConfidence(totalDistance),
            distance: Math.round(totalDistance * 100) / 100,
            distanceLabel: '\u0394E=' + m.dE.toFixed(1) + (alphaDiff > 0.01 ? ' \u03b1\u00b1' + (alphaDiff * 100).toFixed(0) + '%' : ''),
        });
    }

    results.sort(function (a, b) { return a.distance - b.distance; });
    return results.slice(0, topN);
}

/**
 * Alpha-aware color matching (forceOpacityMatch = ON).
 *
 * Algorithm:
 * 1. Find the highest alpha token < 1.0 among RGB-matched tokens
 * 2. If targetAlpha > highestNon1Alpha → "near 1.0 zone":
 *    a. Build search range: [targetAlpha - range, min(targetAlpha + range, 0.999)]
 *    b. Find the HIGHEST alpha token < 1.0 within this range
 *    c. Found → return it as primary match
 *    d. Not found → return base token (alpha = 1.0) 
 * 3. If targetAlpha <= highestNon1Alpha → normal zone:
 *    Pick the nearest alpha token, preferring HIGHER alpha when equidistant
 */
function matchColorWithAlphaRule(
    target: ColorValue,
    rgbMatches: Array<{ variable: VariableInfo; dE: number; alpha: number }>,
    settings: PluginSettings,
    topN: number
): MatchCandidate[] {
    var targetAlpha = target.a != null ? target.a : 1;
    var range = settings.opacitySearchRange || 0.1;

    // Separate tokens by alpha
    var alphaTokens: Array<{ variable: VariableInfo; dE: number; alpha: number }> = [];
    var baseTokens: Array<{ variable: VariableInfo; dE: number; alpha: number }> = [];

    for (var i = 0; i < rgbMatches.length; i++) {
        if (rgbMatches[i].alpha >= 0.999) {
            baseTokens.push(rgbMatches[i]);
        } else {
            alphaTokens.push(rgbMatches[i]);
        }
    }

    // Find highest alpha < 1.0
    var highestNon1Alpha = 0;
    for (var j = 0; j < alphaTokens.length; j++) {
        if (alphaTokens[j].alpha > highestNon1Alpha) {
            highestNon1Alpha = alphaTokens[j].alpha;
        }
    }

    // No alpha tokens at all → fall back to normal matching
    if (alphaTokens.length === 0) {
        return normalColorMatch(target, rgbMatches, topN);
    }

    // Is the target in the "near 1.0 zone"?
    if (targetAlpha > highestNon1Alpha) {
        // Near-1.0 zone: use range to find the HIGHEST alpha token < 1.0
        var lower = targetAlpha - range;
        var upper = Math.min(targetAlpha + range, 0.999);

        var bestAlphaToken: { variable: VariableInfo; dE: number; alpha: number } | null = null;
        var bestAlphaVal = 0;

        for (var k = 0; k < alphaTokens.length; k++) {
            var at = alphaTokens[k];
            if (at.alpha >= lower && at.alpha <= upper && at.alpha > bestAlphaVal) {
                bestAlphaVal = at.alpha;
                bestAlphaToken = at;
            }
        }

        if (bestAlphaToken) {
            // Found alpha token in range → return it as primary match
            var alphaDiff = Math.abs(targetAlpha - bestAlphaToken.alpha);
            var result: MatchCandidate = {
                variable: bestAlphaToken.variable,
                confidence: Math.max(50, Math.round(100 - bestAlphaToken.dE * 5 - alphaDiff * 20)),
                distance: Math.round((bestAlphaToken.dE + alphaDiff * 5) * 100) / 100,
                distanceLabel: '\u0394E=' + bestAlphaToken.dE.toFixed(1) + ' \u03b1=' + (bestAlphaToken.alpha * 100).toFixed(0) + '%',
            };

            // Also return alternatives (other alpha tokens + base)
            var results: MatchCandidate[] = [result];
            var addedIds: string[] = [bestAlphaToken.variable.id];

            // Add base token as alternative
            for (var b = 0; b < baseTokens.length && results.length < topN; b++) {
                if (addedIds.indexOf(baseTokens[b].variable.id) < 0) {
                    results.push({
                        variable: baseTokens[b].variable,
                        confidence: deltaEToConfidence(baseTokens[b].dE),
                        distance: Math.round(baseTokens[b].dE * 100) / 100,
                        distanceLabel: '\u0394E=' + baseTokens[b].dE.toFixed(1) + ' \u03b1=100%',
                    });
                    addedIds.push(baseTokens[b].variable.id);
                }
            }

            // Add other alpha tokens as alternatives
            for (var c = 0; c < alphaTokens.length && results.length < topN; c++) {
                if (addedIds.indexOf(alphaTokens[c].variable.id) < 0) {
                    var ad = Math.abs(targetAlpha - alphaTokens[c].alpha);
                    results.push({
                        variable: alphaTokens[c].variable,
                        confidence: Math.max(30, Math.round(100 - alphaTokens[c].dE * 5 - ad * 30)),
                        distance: Math.round((alphaTokens[c].dE + ad * 10) * 100) / 100,
                        distanceLabel: '\u0394E=' + alphaTokens[c].dE.toFixed(1) + ' \u03b1=' + (alphaTokens[c].alpha * 100).toFixed(0) + '%',
                    });
                    addedIds.push(alphaTokens[c].variable.id);
                }
            }

            return results;
        } else {
            // No alpha token in range → fall back to base (1.0) token
            return normalColorMatch(target, baseTokens.length > 0 ? baseTokens : rgbMatches, topN);
        }
    }

    // Normal zone (targetAlpha <= highestNon1Alpha):
    // Find nearest alpha token, prefer HIGHER alpha when equidistant
    var sorted = alphaTokens.slice().sort(function (a, b) {
        var diffA = Math.abs(targetAlpha - a.alpha);
        var diffB = Math.abs(targetAlpha - b.alpha);
        if (Math.abs(diffA - diffB) < 0.001) {
            // Equidistant → prefer higher alpha (round UP)
            return b.alpha - a.alpha;
        }
        return diffA - diffB;
    });

    var results: MatchCandidate[] = [];
    var addedIds: string[] = [];

    for (var s = 0; s < sorted.length && results.length < topN; s++) {
        var st = sorted[s];
        var ad = Math.abs(targetAlpha - st.alpha);
        results.push({
            variable: st.variable,
            confidence: Math.max(40, Math.round(100 - st.dE * 5 - ad * 30)),
            distance: Math.round((st.dE + ad * 10) * 100) / 100,
            distanceLabel: '\u0394E=' + st.dE.toFixed(1) + ' \u03b1=' + (st.alpha * 100).toFixed(0) + '%',
        });
        addedIds.push(st.variable.id);
    }

    // Add base tokens as alternatives
    for (var bt2 = 0; bt2 < baseTokens.length && results.length < topN; bt2++) {
        if (addedIds.indexOf(baseTokens[bt2].variable.id) < 0) {
            results.push({
                variable: baseTokens[bt2].variable,
                confidence: deltaEToConfidence(baseTokens[bt2].dE),
                distance: Math.round(baseTokens[bt2].dE * 100) / 100,
                distanceLabel: '\u0394E=' + baseTokens[bt2].dE.toFixed(1) + ' \u03b1=100%',
            });
        }
    }

    return results;
}

/**
 * Convert Delta E distance to confidence percentage (0-100).
 *
 * ΔE = 0   → 100% confidence
 * ΔE = 1   → 98%  (imperceptible difference)
 * ΔE = 3   → 85%  (barely perceptible)
 * ΔE = 5   → 70%  (noticeable)
 * ΔE = 10  → 50%  (significantly different)
 */
function deltaEToConfidence(dE: number): number {
    if (dE <= 0) return 100;
    if (dE >= 20) return 0;

    // Exponential decay curve
    var confidence = 100 * Math.exp(-0.07 * dE * dE);
    return Math.round(Math.max(0, Math.min(100, confidence)));
}
