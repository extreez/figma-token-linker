// ============================================================
// Number Matcher — Finds closest FLOAT variables by numeric proximity
// ============================================================

import { VariableInfo, MatchCandidate, PropertyCategory } from '../types/messages';

/**
 * Find the closest numeric variables to a target value.
 *
 * @param target - Target numeric value
 * @param candidates - Available FLOAT variables
 * @param category - Property category (affects matching strategy)
 * @param maxDiffPercent - Maximum acceptable difference in percent (default: 10)
 * @param topN - Number of top results to return (default: 3)
 */
export function matchNumber(
    target: number,
    candidates: VariableInfo[],
    category: PropertyCategory,
    maxDiffPercent: number = 10,
    topN: number = 3
): MatchCandidate[] {
    const results: MatchCandidate[] = [];

    for (const variable of candidates) {
        if (variable.resolvedType !== 'FLOAT') continue;

        const varValue = variable.value as number;
        const absDiff = Math.abs(target - varValue);
        const percentDiff = target !== 0 ? (absDiff / Math.abs(target)) * 100 : (varValue === 0 ? 0 : 100);

        // Apply category-specific tolerance
        const maxAllowed = getMaxAllowedDiff(category, target, maxDiffPercent);

        if (absDiff <= maxAllowed) {
            results.push({
                variable,
                confidence: diffToConfidence(absDiff, target, category),
                distance: Math.round(absDiff * 100) / 100,
                distanceLabel: formatDiffLabel(absDiff, percentDiff, category),
            });
        }
    }

    // Sort by distance (ascending = best match first)
    results.sort((a, b) => a.distance - b.distance);

    return results.slice(0, topN);
}

/**
 * Get maximum allowed difference based on category context.
 * Different property types have different sensitivity thresholds.
 */
function getMaxAllowedDiff(
    category: PropertyCategory,
    target: number,
    maxDiffPercent: number
): number {
    const percentBased = Math.abs(target * maxDiffPercent / 100);

    switch (category) {
        case 'opacity':
            // Opacity is 0-1, very sensitive
            return Math.max(0.02, percentBased);

        case 'radius':
            // Corner radius — up to 2px or % based
            return Math.max(2, percentBased);

        case 'spacing':
            // Spacing — up to 2px or % based
            return Math.max(2, percentBased);

        case 'stroke':
            // Stroke weight — up to 1px or % based
            return Math.max(1, percentBased);

        case 'typography':
            // Font size, line height — up to 1px or % based
            return Math.max(1, percentBased);

        case 'size':
            // Width/height — more lenient
            return Math.max(4, percentBased);

        case 'effect':
            // Shadow blur, spread — moderate
            return Math.max(2, percentBased);

        default:
            return percentBased;
    }
}

/**
 * Convert numeric difference to confidence percentage (0-100).
 */
function diffToConfidence(
    absDiff: number,
    target: number,
    category: PropertyCategory
): number {
    // Exact match
    if (absDiff === 0) return 100;

    // Special case for opacity (0-1 range)
    if (category === 'opacity') {
        const normalized = absDiff / 0.1; // 10% opacity = full diff
        return Math.round(Math.max(0, 100 * Math.exp(-2 * normalized * normalized)));
    }

    // For all other categories, use percentage-based confidence
    const percentDiff = target !== 0 ? (absDiff / Math.abs(target)) * 100 : absDiff * 100;

    if (percentDiff <= 0.5) return 99;
    if (percentDiff <= 1) return 97;
    if (percentDiff <= 2) return 93;
    if (percentDiff <= 5) return 85;
    if (percentDiff <= 10) return 70;
    if (percentDiff <= 20) return 50;

    return Math.round(Math.max(0, 100 - percentDiff * 3));
}

/**
 * Format a human-readable difference label
 */
function formatDiffLabel(
    absDiff: number,
    percentDiff: number,
    category: PropertyCategory
): string {
    if (absDiff === 0) return 'Точное совпадение';

    if (category === 'opacity') {
        return `Δ${(absDiff * 100).toFixed(1)}%`;
    }

    if (absDiff < 1) {
        return `Δ${absDiff.toFixed(2)}px (${percentDiff.toFixed(1)}%)`;
    }

    return `Δ${absDiff.toFixed(1)}px (${percentDiff.toFixed(1)}%)`;
}
