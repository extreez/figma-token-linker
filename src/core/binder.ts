// ============================================================
// Binder — Applies variable bindings to Figma nodes
// ============================================================

import {
    BindingRequest,
    BindingResult,
    BindingSummary,
} from '../types/messages';

/**
 * Apply a list of binding requests to Figma nodes.
 * Each request binds one property of one node to a variable.
 *
 * @returns Results and summary of applied bindings
 */
export async function applyBindings(
    bindings: BindingRequest[]
): Promise<{ results: BindingResult[]; summary: BindingSummary }> {
    const results: BindingResult[] = [];
    let applied = 0;
    let skipped = 0;
    let errors = 0;

    for (const request of bindings) {
        try {
            const node = await figma.getNodeByIdAsync(request.nodeId) as SceneNode;
            if (!node) {
                results.push({ request, success: false, error: `Нода не найдена: ${request.nodeId}` });
                errors++;
                continue;
            }

            const variable = await figma.variables.getVariableByIdAsync(request.variableId);
            if (!variable) {
                results.push({ request, success: false, error: `Переменная не найдена: ${request.variableId}` });
                errors++;
                continue;
            }

            const success = await bindPropertyToVariable(node, request, variable);

            if (success) {
                results.push({ request, success: true });
                applied++;
            } else {
                results.push({ request, success: false, error: 'Не удалось привязать переменную' });
                skipped++;
            }
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            results.push({ request, success: false, error: msg });
            errors++;
        }
    }

    return {
        results,
        summary: {
            total: bindings.length,
            applied,
            skipped,
            errors,
        },
    };
}

/**
 * Bind a single property to a variable on a node.
 */
async function bindPropertyToVariable(
    node: SceneNode,
    request: BindingRequest,
    variable: Variable
): Promise<boolean> {
    const { field, category } = request;

    // ---- Color bindings (fills, strokes) ----
    if (category === 'color') {
        if (field.startsWith('fills[')) {
            const index = parseIndex(field);
            return bindPaintVariable(node, 'fills', index, variable);
        }

        if (field.startsWith('strokes[')) {
            const index = parseIndex(field);
            return bindPaintVariable(node, 'strokes', index, variable);
        }

        if (field.startsWith('effects[') && field.endsWith('.color')) {
            // Effect color binding requires special handling
            const index = parseIndex(field);
            return bindEffectColorVariable(node, index, variable);
        }
    }

    // ---- Numeric bindings (direct node fields) ----
    const directFields = [
        'cornerRadius', 'topLeftRadius', 'topRightRadius',
        'bottomRightRadius', 'bottomLeftRadius',
        'opacity', 'strokeWeight',
        'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
        'itemSpacing', 'counterAxisSpacing',
        'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
        'fontSize', 'lineHeight', 'letterSpacing', 'paragraphSpacing',
    ];

    if (directFields.includes(field)) {
        if ('setBoundVariable' in node) {
            (node as any).setBoundVariable(field as any, variable);
            return true;
        }
        return false;
    }

    // ---- Effect numeric bindings (blur, spread) ----
    if (field.startsWith('effects[') && (field.endsWith('.radius') || field.endsWith('.spread'))) {
        // Effect numeric properties require setBoundVariableForEffect
        // This is complex and depends on Figma API support
        // For now, skip these
        return false;
    }

    return false;
}

/**
 * Bind a variable to a paint (fill or stroke) at a specific index.
 */
function bindPaintVariable(
    node: SceneNode,
    paintType: 'fills' | 'strokes',
    index: number,
    variable: Variable
): boolean {
    if (!(paintType in node)) return false;

    try {
        const paints = (node as any)[paintType] as readonly Paint[];
        if (!paints || index >= paints.length) return false;

        // Use setBoundVariable for paint color
        if ('setBoundVariable' in node) {
            // For fills/strokes, we need to use the paint-specific API
            const paint = paints[index];
            if (paint.type === 'SOLID') {
                // Clone paints array and set the variable binding
                const newPaints = [...paints];
                const newPaint = figma.variables.setBoundVariableForPaint(
                    paint as SolidPaint,
                    'color',
                    variable
                );
                newPaints[index] = newPaint;
                (node as any)[paintType] = newPaints;
                return true;
            }
        }

        return false;
    } catch {
        return false;
    }
}

/**
 * Bind a variable to an effect's color at a specific index.
 */
function bindEffectColorVariable(
    node: SceneNode,
    index: number,
    variable: Variable
): boolean {
    if (!('effects' in node)) return false;

    try {
        const effects = (node as any).effects as readonly Effect[];
        if (!effects || index >= effects.length) return false;

        const effect = effects[index];
        if (effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') {
            const newEffects = [...effects];
            const newEffect = figma.variables.setBoundVariableForEffect(
                effect as DropShadowEffect,
                'color',
                variable
            );
            newEffects[index] = newEffect;
            (node as any).effects = newEffects;
            return true;
        }

        return false;
    } catch {
        return false;
    }
}

/**
 * Parse array index from field names like "fills[0]" or "effects[2].color"
 */
function parseIndex(field: string): number {
    const match = field.match(/\[(\d+)\]/);
    return match ? parseInt(match[1], 10) : 0;
}
