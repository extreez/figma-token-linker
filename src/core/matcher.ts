// ============================================================
// Matcher Orchestrator v3.2 — Routes properties to the right matcher
// ============================================================

import {
    ExtractedNodeData,
    ExtractedProperty,
    VariableInfo,
    MatchCandidate,
    PropertyMatch,
    NodeMatchResult,
    ColorValue,
    PluginSettings,
} from '../types/messages';
import { matchColor } from '../matchers/color-matcher';
import { matchNumber } from '../matchers/number-matcher';

// Sentinel value used to signal "skip this opacity property"
var SKIP_MARKER: MatchCandidate = { variable: null as any, confidence: -1, distance: -1, distanceLabel: '__SKIP__' };

/**
 * Match all extracted properties against available variables.
 * Routes each property to the appropriate matcher based on its category.
 */
export function matchAll(
    scannedData: ExtractedNodeData[],
    variables: VariableInfo[],
    settings: PluginSettings
): NodeMatchResult[] {
    const colorVars = variables.filter((v) => v.resolvedType === 'COLOR');
    const floatVars = variables.filter((v) => v.resolvedType === 'FLOAT');

    const results: NodeMatchResult[] = [];

    for (const nodeData of scannedData) {
        const matches: PropertyMatch[] = [];

        for (const prop of nodeData.properties) {
            // Skip already-bound properties — onlyUnbound always takes priority
            if (settings.onlyUnbound && prop.isBound) {
                continue;
            }

            const candidates = matchProperty(prop, colorVars, floatVars, settings);

            // Check for SKIP marker (opacity near-1.0 rule → treat as 1.0, hide)
            if (candidates.length === 1 && candidates[0].distanceLabel === '__SKIP__') {
                continue;
            }

            const bestMatch = candidates.length > 0 ? candidates[0] : null;
            const autoSelect = bestMatch !== null && bestMatch.confidence >= settings.minConfidence;

            matches.push({
                property: prop,
                candidates,
                bestMatch,
                autoSelect,
            });
        }

        // Only include nodes with matches
        if (matches.length > 0) {
            results.push({
                nodeId: nodeData.nodeId,
                nodeName: nodeData.nodeName,
                nodeType: nodeData.nodeType,
                layerPath: nodeData.layerPath,
                matches,
            });
        }
    }

    return results;
}

/**
 * Match a single property against available variables.
 */
function matchProperty(
    prop: ExtractedProperty,
    colorVars: VariableInfo[],
    floatVars: VariableInfo[],
    settings: PluginSettings
): MatchCandidate[] {
    let cv = colorVars;
    let fv = floatVars;

    if (settings.useScopes && prop.expectedScopes) {
        // Empty scopes array means the variable is explicitly restricted from being used anywhere.
        const isAllowed = (v: VariableInfo) => {
            if (!v.scopes || v.scopes.length === 0) return false;
            if (v.scopes.includes('ALL_SCOPES')) return true;
            return prop.expectedScopes!.some(s => v.scopes.includes(s));
        };
        cv = cv.filter(isAllowed);
        fv = fv.filter(isAllowed);
    }

    switch (prop.category) {
        case 'color':
            return matchColor(
                prop.value as ColorValue,
                cv,
                settings,
                settings.maxColorDeltaE,
                settings.topCandidates
            );

        case 'opacity':
            return matchOpacity(prop.value as number, fv, settings);

        case 'spacing':
        case 'size':
        case 'radius':
        case 'stroke':
        case 'effect':
        case 'typography':
            return matchNumber(
                prop.value as number,
                fv,
                prop.category,
                settings.maxNumberDiffPercent,
                settings.topCandidates
            );

        default:
            return [];
    }
}

/**
 * Special opacity matching with near-1.0 rule.
 *
 * Algorithm (when forceOpacityMatch is ON):
 * 1. Find the highest opacity token ≠ 1.0
 * 2. If objectOpacity > that token → "near 1.0 zone":
 *    a. Build search range: [objectOpacity - range, min(objectOpacity + range, 0.999)]
 *    b. Find the HIGHEST non-1.0 token within the range
 *    c. Found → return as match
 *    d. Not found → SKIP (treat as 1.0, don't show property)
 * 3. If objectOpacity ≤ that token → normal matching
 */
function matchOpacity(
    objectOpacity: number,
    floatVars: VariableInfo[],
    settings: PluginSettings
): MatchCandidate[] {
    // Filter to only opacity-like variables (value between 0 and 1)
    var opacityVars: VariableInfo[] = [];
    for (var i = 0; i < floatVars.length; i++) {
        var val = floatVars[i].value as number;
        if (typeof val === 'number' && val > 0 && val <= 1) {
            opacityVars.push(floatVars[i]);
        }
    }

    if (!settings.forceOpacityMatch) {
        // Normal matching
        return matchNumber(objectOpacity, opacityVars, 'opacity',
            settings.maxNumberDiffPercent, settings.topCandidates);
    }

    // --- Special near-1.0 rule ---
    // Step 1: Find the highest non-1.0 token
    var highestNon1 = 0;
    for (var j = 0; j < opacityVars.length; j++) {
        var v = opacityVars[j].value as number;
        if (v < 1 && v > highestNon1) highestNon1 = v;
    }

    // If no non-1.0 tokens exist, skip all opacity
    if (highestNon1 === 0) {
        return [SKIP_MARKER];
    }

    // Step 2: Is the object in the "near 1.0 zone"?
    if (objectOpacity > highestNon1) {
        // Step 2a: Search range around objectOpacity
        var range = settings.opacitySearchRange || 0.1;
        var lower = objectOpacity - range;
        var upper = Math.min(objectOpacity + range, 0.999);

        // Step 2b: Find the HIGHEST non-1.0 token within [lower, upper]
        var bestVar: VariableInfo | null = null;
        var bestVal = 0;
        for (var k = 0; k < opacityVars.length; k++) {
            var ov = opacityVars[k].value as number;
            if (ov < 1 && ov >= lower && ov <= upper && ov > bestVal) {
                bestVal = ov;
                bestVar = opacityVars[k];
            }
        }

        if (bestVar) {
            // Step 2c: Found — match with calculated confidence
            var diff = Math.abs(objectOpacity - bestVal);
            var confidence = Math.max(50, Math.round(100 - diff * 100));
            return [{
                variable: bestVar,
                confidence: confidence,
                distance: diff,
                distanceLabel: '\u0394 ' + diff.toFixed(2),
            }];
        } else {
            // Step 2d: Not found — skip (treat as 1.0)
            return [SKIP_MARKER];
        }
    }

    // Step 3: Object opacity is at or below the highest token — normal rules
    return matchNumber(objectOpacity, opacityVars, 'opacity',
        settings.maxNumberDiffPercent, settings.topCandidates);
}
