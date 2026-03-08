// ============================================================
// Scanner v2.0 — Extracts bindable properties with filtering
// ============================================================

import {
    ExtractedNodeData,
    ExtractedProperty,
    PropertyCategory,
    ColorValue,
    PluginSettings,
} from '../types/messages';

let propertyIdCounter = 0;

function generatePropertyId(): string {
    return `prop_${++propertyIdCounter}`;
}

/**
 * Scan selected nodes with filtering based on settings.
 */
export async function scanSelection(
    selection: readonly SceneNode[],
    settings: PluginSettings
): Promise<ExtractedNodeData[]> {
    propertyIdCounter = 0;
    return scanNodesRecursive(selection, settings, '');
}

/**
 * Internal recursive scanner with path tracking.
 */
async function scanNodesRecursive(
    nodes: readonly SceneNode[],
    settings: PluginSettings,
    parentPath: string
): Promise<ExtractedNodeData[]> {
    const results: ExtractedNodeData[] = [];

    for (const node of nodes) {
        const layerPath = parentPath ? `${parentPath} > ${node.name}` : node.name;

        // --- Hard skip: component/instance type ---
        const hardSkip = shouldHardSkipNode(node, settings);

        if (!hardSkip) {
            // --- Soft filter: name/path include/exclude ---
            // These only prevent extracting the node's own properties,
            // but we still recurse into children
            const passesFilter = passesNodeFilter(node, layerPath, settings);

            if (passesFilter) {
                const nodeData = await extractNodeProperties(node, layerPath, settings);
                if (nodeData.properties.length > 0) {
                    results.push(nodeData);
                }
            }
        }

        // Always recurse into children (filters only affect individual node)
        if ('children' in node) {
            const childResults = await scanNodesRecursive(
                (node as any).children,
                settings,
                layerPath
            );
            results.push(...childResults);
        }
    }

    return results;
}

/**
 * Hard skip: component/instance type — stops recursion too.
 */
function shouldHardSkipNode(
    node: SceneNode,
    settings: PluginSettings
): boolean {
    if (settings.ignoreComponents && node.type === 'COMPONENT') return true;
    if (settings.ignoreInstances && node.type === 'INSTANCE') return true;
    return false;
}

/**
 * Soft filter: name/path include/exclude — only affects this node, NOT children.
 * Returns true if the node passes (should be scanned).
 */
function passesNodeFilter(
    node: SceneNode,
    layerPath: string,
    settings: PluginSettings
): boolean {
    // Node name include filter (whitelist)
    if (settings.nodeIncludeFilter) {
        if (!matchesFilter(node.name, settings.nodeIncludeFilter)) return false;
    }

    // Node name exclude filter (blacklist)
    if (settings.nodeExcludeFilter) {
        if (matchesFilter(node.name, settings.nodeExcludeFilter)) return false;
    }

    // Layer path include filter
    if (settings.nodePathIncludeFilter) {
        if (!matchesFilter(layerPath, settings.nodePathIncludeFilter)) return false;
    }

    // Layer path exclude filter
    if (settings.nodePathExcludeFilter) {
        if (matchesFilter(layerPath, settings.nodePathExcludeFilter)) return false;
    }

    return true;
}

/**
 * Check if a string matches a filter pattern.
 * Supports /regex/flags or comma-separated basic text.
 */
function matchesFilter(value: string, filter: string): boolean {
    if (!filter) return false;
    const trimmedFilter = filter.trim();

    // Check if the entire filter is a regex (e.g., /button/i)
    if (trimmedFilter.startsWith('/') && trimmedFilter.lastIndexOf('/') > 0) {
        try {
            const lastSlash = trimmedFilter.lastIndexOf('/');
            const regexBody = trimmedFilter.slice(1, lastSlash);
            const flags = trimmedFilter.slice(lastSlash + 1) || 'i';
            const regex = new RegExp(regexBody, flags);
            return regex.test(value);
        } catch {
            // Invalid regex, fall through to simple contains
        }
    }

    // Simple contains (comma-separated, case-insensitive)
    const parts = filter.split(',').map(p => p.trim()).filter(Boolean);
    const valueLower = value.toLowerCase();

    for (const part of parts) {
        if (valueLower.includes(part.toLowerCase())) return true;
    }

    return false;
}

/**
 * Extract all bindable properties from a single node,
 * filtered by enabled categories.
 */
async function extractNodeProperties(
    node: SceneNode,
    layerPath: string,
    settings: PluginSettings
): Promise<ExtractedNodeData> {
    const properties: ExtractedProperty[] = [];
    const boundVars = ('boundVariables' in node) ? (node as any).boundVariables : {};
    const cats = settings.enabledCategories;

    // --- Colors: Fills ---
    if (cats.includes('color') && 'fills' in node && Array.isArray(node.fills)) {
        const fills = node.fills as readonly Paint[];
        for (let fi = 0; fi < fills.length; fi++) {
            const fill = fills[fi];
            if (fill.type === 'SOLID') {
                const color: ColorValue = {
                    r: fill.color.r,
                    g: fill.color.g,
                    b: fill.color.b,
                    a: fill.opacity != null ? fill.opacity : 1,
                };
                const isBound = hasBoundVariable(boundVars, 'fills', fi);
                const boundInfo = await getBoundVariableInfo(boundVars, 'fills', fi);

                properties.push({
                    id: generatePropertyId(),
                    field: `fills[${fi}]`,
                    category: 'color',
                    label: fills.length > 1 ? `Fill ${fi + 1}` : 'Fill',
                    value: color,
                    displayValue: rgbToHex(color),
                    isBound,
                    boundVariableId: boundInfo ? boundInfo.id : undefined,
                    boundVariableName: boundInfo ? boundInfo.name : undefined,
                    expectedScopes: node.type === 'TEXT' ? ['TEXT_FILL', 'ALL_FILLS'] : ['SHAPE_FILL', 'FRAME_FILL', 'ALL_FILLS'],
                });
            }
        }
    }

    // --- Colors: Strokes ---
    if (cats.includes('color') && 'strokes' in node && Array.isArray(node.strokes)) {
        const strokes = node.strokes as readonly Paint[];
        for (let si = 0; si < strokes.length; si++) {
            const stroke = strokes[si];
            if (stroke.type === 'SOLID') {
                const color: ColorValue = {
                    r: stroke.color.r,
                    g: stroke.color.g,
                    b: stroke.color.b,
                    a: stroke.opacity != null ? stroke.opacity : 1,
                };
                const isBound = hasBoundVariable(boundVars, 'strokes', si);
                const boundInfo = await getBoundVariableInfo(boundVars, 'strokes', si);

                properties.push({
                    id: generatePropertyId(),
                    field: `strokes[${si}]`,
                    category: 'color',
                    label: strokes.length > 1 ? `Stroke ${si + 1}` : 'Stroke',
                    value: color,
                    displayValue: rgbToHex(color),
                    isBound,
                    boundVariableId: boundInfo ? boundInfo.id : undefined,
                    boundVariableName: boundInfo ? boundInfo.name : undefined,
                    expectedScopes: ['STROKE_COLOR', 'ALL_SCOPES'],
                });
            }
        }
    }

    // --- Corner Radius ---
    if (cats.includes('radius') && 'cornerRadius' in node) {
        const n = node as any;
        if (typeof n.cornerRadius === 'number' && n.cornerRadius !== figma.mixed) {
            const isBound = hasBoundVariable(boundVars, 'topLeftRadius');
            const boundInfo = await getBoundVariableInfo(boundVars, 'topLeftRadius');
            properties.push({
                id: generatePropertyId(),
                field: 'cornerRadius',
                category: 'radius',
                label: 'Radius',
                value: n.cornerRadius,
                displayValue: `${n.cornerRadius}px`,
                isBound,
                boundVariableId: boundInfo ? boundInfo.id : undefined,
                boundVariableName: boundInfo ? boundInfo.name : undefined,
                expectedScopes: ['CORNER_RADIUS', 'ALL_SCOPES'],
            });
        } else if (n.cornerRadius === figma.mixed) {
            const corners = [
                { field: 'topLeftRadius', label: 'Radius ↖', value: n.topLeftRadius },
                { field: 'topRightRadius', label: 'Radius ↗', value: n.topRightRadius },
                { field: 'bottomRightRadius', label: 'Radius ↘', value: n.bottomRightRadius },
                { field: 'bottomLeftRadius', label: 'Radius ↙', value: n.bottomLeftRadius },
            ];
            for (const corner of corners) {
                if (typeof corner.value === 'number' && corner.value > 0) {
                    const isBound = hasBoundVariable(boundVars, corner.field);
                    const boundInfo = await getBoundVariableInfo(boundVars, corner.field);
                    properties.push({
                        id: generatePropertyId(),
                        field: corner.field,
                        category: 'radius',
                        label: corner.label,
                        value: corner.value,
                        displayValue: `${corner.value}px`,
                        isBound,
                        boundVariableId: boundInfo ? boundInfo.id : undefined,
                        boundVariableName: boundInfo ? boundInfo.name : undefined,
                        expectedScopes: ['CORNER_RADIUS', 'ALL_SCOPES'],
                    });
                }
            }
        }
    }

    // --- Opacity ---
    if (cats.includes('opacity') && 'opacity' in node && typeof node.opacity === 'number' && node.opacity < 1) {
        const isBound = hasBoundVariable(boundVars, 'opacity');
        const boundInfo = await getBoundVariableInfo(boundVars, 'opacity');
        properties.push({
            id: generatePropertyId(),
            field: 'opacity',
            category: 'opacity',
            label: 'Opacity',
            value: node.opacity,
            displayValue: `${Math.round(node.opacity * 100)}%`,
            isBound,
            boundVariableId: boundInfo ? boundInfo.id : undefined,
            boundVariableName: boundInfo ? boundInfo.name : undefined,
            expectedScopes: ['OPACITY', 'ALL_SCOPES'],
        });
    }

    // --- Stroke Weight ---
    if (cats.includes('stroke') && 'strokeWeight' in node && typeof node.strokeWeight === 'number' && node.strokeWeight > 0) {
        const isBound = hasBoundVariable(boundVars, 'strokeWeight');
        const boundInfo = await getBoundVariableInfo(boundVars, 'strokeWeight');
        properties.push({
            id: generatePropertyId(),
            field: 'strokeWeight',
            category: 'stroke',
            label: 'Stroke weight',
            value: node.strokeWeight as number,
            displayValue: `${node.strokeWeight}px`,
            isBound,
            boundVariableId: boundInfo ? boundInfo.id : undefined,
            boundVariableName: boundInfo ? boundInfo.name : undefined,
            expectedScopes: ['STROKE_FLOAT', 'ALL_SCOPES'],
        });
    }

    // --- Spacing (Auto Layout) ---
    if (cats.includes('spacing') && 'paddingTop' in node) {
        const frame = node as any;
        const spacingProps = [
            { field: 'paddingTop', label: 'Padding top', value: frame.paddingTop },
            { field: 'paddingRight', label: 'Padding right', value: frame.paddingRight },
            { field: 'paddingBottom', label: 'Padding bottom', value: frame.paddingBottom },
            { field: 'paddingLeft', label: 'Padding left', value: frame.paddingLeft },
        ];
        for (const sp of spacingProps) {
            if (typeof sp.value === 'number' && sp.value > 0) {
                const isBound = hasBoundVariable(boundVars, sp.field);
                const boundInfo = await getBoundVariableInfo(boundVars, sp.field);
                properties.push({
                    id: generatePropertyId(),
                    field: sp.field,
                    category: 'spacing',
                    label: sp.label,
                    value: sp.value,
                    displayValue: `${sp.value}px`,
                    isBound,
                    boundVariableId: boundInfo ? boundInfo.id : undefined,
                    boundVariableName: boundInfo ? boundInfo.name : undefined,
                    expectedScopes: ['GAP', 'ALL_SCOPES'], // Actually GAP is for itemSpacing. Spacing padding goes elsewhere, but padding scopes are not strictly standardized in Figma as 'PADDING' or we might just use 'ALL_SCOPES'. Actually Figma's API use GAP for auto layout padding. Let's use ['GAP', 'ALL_SCOPES']
                });
            }
        }

        if ('itemSpacing' in frame && typeof frame.itemSpacing === 'number' && frame.itemSpacing > 0) {
            const isBound = hasBoundVariable(boundVars, 'itemSpacing');
            const boundInfo = await getBoundVariableInfo(boundVars, 'itemSpacing');
            properties.push({
                id: generatePropertyId(),
                field: 'itemSpacing',
                category: 'spacing',
                label: 'Gap',
                value: frame.itemSpacing,
                displayValue: `${frame.itemSpacing}px`,
                isBound,
                boundVariableId: boundInfo ? boundInfo.id : undefined,
                boundVariableName: boundInfo ? boundInfo.name : undefined,
                expectedScopes: ['GAP', 'ALL_SCOPES'],
            });
        }

        if ('counterAxisSpacing' in frame && typeof frame.counterAxisSpacing === 'number' && frame.counterAxisSpacing > 0) {
            const isBound = hasBoundVariable(boundVars, 'counterAxisSpacing');
            const boundInfo = await getBoundVariableInfo(boundVars, 'counterAxisSpacing');
            properties.push({
                id: generatePropertyId(),
                field: 'counterAxisSpacing',
                category: 'spacing',
                label: 'Cross gap',
                value: frame.counterAxisSpacing,
                displayValue: `${frame.counterAxisSpacing}px`,
                isBound,
                boundVariableId: boundInfo ? boundInfo.id : undefined,
                boundVariableName: boundInfo ? boundInfo.name : undefined,
                expectedScopes: ['GAP', 'ALL_SCOPES'],
            });
        }
    }

    // --- Size ---
    if (cats.includes('size') && 'width' in node && 'height' in node) {
        const sizeProps: { field: string; label: string; value: number }[] = [
            { field: 'width', label: 'Width', value: node.width },
            { field: 'height', label: 'Height', value: node.height },
        ];
        if ('minWidth' in node) {
            const frame = node as any;
            if (frame.minWidth != null && frame.minWidth > 0) sizeProps.push({ field: 'minWidth', label: 'Min width', value: frame.minWidth });
            if (frame.maxWidth != null && frame.maxWidth < Infinity) sizeProps.push({ field: 'maxWidth', label: 'Max width', value: frame.maxWidth });
            if (frame.minHeight != null && frame.minHeight > 0) sizeProps.push({ field: 'minHeight', label: 'Min height', value: frame.minHeight });
            if (frame.maxHeight != null && frame.maxHeight < Infinity) sizeProps.push({ field: 'maxHeight', label: 'Max height', value: frame.maxHeight });
        }
        for (const sp of sizeProps) {
            if (sp.value > 0) {
                const isBound = hasBoundVariable(boundVars, sp.field);
                const boundInfo = await getBoundVariableInfo(boundVars, sp.field);
                properties.push({
                    id: generatePropertyId(),
                    field: sp.field,
                    category: 'size',
                    label: sp.label,
                    value: sp.value,
                    displayValue: `${Math.round(sp.value * 100) / 100}px`,
                    isBound,
                    boundVariableId: boundInfo ? boundInfo.id : undefined,
                    boundVariableName: boundInfo ? boundInfo.name : undefined,
                    expectedScopes: ['WIDTH', 'HEIGHT', 'ALL_SCOPES'], // We use both since we map both sizes
                });
            }
        }
    }

    // --- Typography ---
    if (cats.includes('typography') && node.type === 'TEXT') {
        const textNode = node as TextNode;

        if (typeof textNode.fontSize === 'number') {
            const isBound = hasBoundVariable(boundVars, 'fontSize');
            const boundInfo = await getBoundVariableInfo(boundVars, 'fontSize');
            properties.push({
                id: generatePropertyId(),
                field: 'fontSize',
                category: 'typography',
                label: 'Font size',
                value: textNode.fontSize,
                displayValue: `${textNode.fontSize}px`,
                isBound,
                boundVariableId: boundInfo ? boundInfo.id : undefined,
                boundVariableName: boundInfo ? boundInfo.name : undefined,
                expectedScopes: ['FONT_SIZE', 'ALL_SCOPES'],
            });
        }

        if (textNode.lineHeight !== figma.mixed && typeof textNode.lineHeight === 'object') {
            const lh = textNode.lineHeight as any;
            if (lh.unit === 'PIXELS' || lh.unit === 'PERCENT') {
                const isBound = hasBoundVariable(boundVars, 'lineHeight');
                const boundInfo = await getBoundVariableInfo(boundVars, 'lineHeight');
                properties.push({
                    id: generatePropertyId(),
                    field: 'lineHeight',
                    category: 'typography',
                    label: 'Line height',
                    value: lh.value,
                    displayValue: `${lh.value}${lh.unit === 'PIXELS' ? 'px' : '%'}`,
                    isBound,
                    boundVariableId: boundInfo ? boundInfo.id : undefined,
                    boundVariableName: boundInfo ? boundInfo.name : undefined,
                    expectedScopes: ['LINE_HEIGHT', 'ALL_SCOPES'],
                });
            }
        }

        if (textNode.letterSpacing !== figma.mixed && typeof textNode.letterSpacing === 'object') {
            const ls = textNode.letterSpacing as any;
            if (ls.unit === 'PIXELS' && ls.value !== 0) {
                const isBound = hasBoundVariable(boundVars, 'letterSpacing');
                const boundInfo = await getBoundVariableInfo(boundVars, 'letterSpacing');
                properties.push({
                    id: generatePropertyId(),
                    field: 'letterSpacing',
                    category: 'typography',
                    label: 'Letter spacing',
                    value: ls.value,
                    displayValue: `${ls.value}px`,
                    isBound,
                    boundVariableId: boundInfo ? boundInfo.id : undefined,
                    boundVariableName: boundInfo ? boundInfo.name : undefined,
                    expectedScopes: ['LETTER_SPACING', 'ALL_SCOPES'],
                });
            }
        }

        if (typeof textNode.paragraphSpacing === 'number' && textNode.paragraphSpacing > 0) {
            const isBound = hasBoundVariable(boundVars, 'paragraphSpacing');
            const boundInfo = await getBoundVariableInfo(boundVars, 'paragraphSpacing');
            properties.push({
                id: generatePropertyId(),
                field: 'paragraphSpacing',
                category: 'typography',
                label: 'Paragraph spacing',
                value: textNode.paragraphSpacing,
                displayValue: `${textNode.paragraphSpacing}px`,
                isBound,
                boundVariableId: boundInfo ? boundInfo.id : undefined,
                boundVariableName: boundInfo ? boundInfo.name : undefined,
                expectedScopes: ['PARAGRAPH_SPACING', 'ALL_SCOPES'],
            });
        }
    }

    // --- Effects ---
    if (cats.includes('effect') && 'effects' in node && Array.isArray(node.effects)) {
        const effects = node.effects as readonly Effect[];
        effects.forEach((effect, index) => {
            if (effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') {
                const shadow = effect as DropShadowEffect;
                if (cats.includes('color')) {
                    properties.push({
                        id: generatePropertyId(),
                        field: `effects[${index}].color`,
                        category: 'color',
                        label: effect.type === 'DROP_SHADOW' ? 'Shadow color' : 'Inner shadow color',
                        value: { r: shadow.color.r, g: shadow.color.g, b: shadow.color.b, a: shadow.color.a },
                        displayValue: rgbToHex({ r: shadow.color.r, g: shadow.color.g, b: shadow.color.b, a: shadow.color.a }),
                        isBound: false,
                        expectedScopes: ['EFFECT_COLOR', 'ALL_SCOPES'],
                    });
                }
                if (shadow.radius > 0) {
                    properties.push({
                        id: generatePropertyId(),
                        field: `effects[${index}].radius`,
                        category: 'effect',
                        label: effect.type === 'DROP_SHADOW' ? 'Shadow blur' : 'Inner shadow blur',
                        value: shadow.radius,
                        displayValue: `${shadow.radius}px`,
                        isBound: false,
                        expectedScopes: ['EFFECT_FLOAT', 'ALL_SCOPES'],
                    });
                }
                if (shadow.spread && shadow.spread !== 0) {
                    properties.push({
                        id: generatePropertyId(),
                        field: `effects[${index}].spread`,
                        category: 'effect',
                        label: effect.type === 'DROP_SHADOW' ? 'Shadow spread' : 'Inner shadow spread',
                        value: shadow.spread,
                        displayValue: `${shadow.spread}px`,
                        isBound: false,
                        expectedScopes: ['EFFECT_FLOAT', 'ALL_SCOPES'],
                    });
                }
            }
            if (effect.type === 'LAYER_BLUR' || effect.type === 'BACKGROUND_BLUR') {
                const blur = effect as BlurEffect;
                properties.push({
                    id: generatePropertyId(),
                    field: `effects[${index}].radius`,
                    category: 'effect',
                    label: effect.type === 'LAYER_BLUR' ? 'Layer blur' : 'Background blur',
                    value: blur.radius,
                    displayValue: `${blur.radius}px`,
                    isBound: false,
                    expectedScopes: ['EFFECT_FLOAT', 'ALL_SCOPES'],
                });
            }
        });
    }

    return {
        nodeId: node.id,
        nodeName: node.name,
        nodeType: node.type,
        layerPath,
        properties,
    };
}

// ============================================================
// Utility functions
// ============================================================

function hasBoundVariable(boundVars: any, field: string, _index?: number): boolean {
    if (!boundVars) return false;
    if (_index != null) {
        if (boundVars[field] && Array.isArray(boundVars[field])) {
            const entry = boundVars[field][_index];
            if (!entry) return false;
            // Handle both structures: {color: VariableAlias} or VariableAlias directly
            if (entry.color && entry.color.id) return true;
            if (entry.id) return true;
            return false;
        }
        return false;
    }
    return !!boundVars[field];
}

async function getBoundVariableInfo(boundVars: any, field: string, _index?: number): Promise<{ id: string; name: string } | undefined> {
    if (!boundVars) return undefined;
    var alias: any;

    if (_index != null) {
        if (boundVars[field] && Array.isArray(boundVars[field])) {
            const entry = boundVars[field][_index];
            if (!entry) return undefined;
            // Handle both structures: {color: VariableAlias} or VariableAlias directly
            alias = (entry.color && entry.color.id) ? entry.color : entry;
        }
    } else {
        alias = boundVars[field];
    }

    if (!alias || !alias.id) return undefined;

    try {
        const variable = await figma.variables.getVariableByIdAsync(alias.id);
        if (variable) {
            return { id: variable.id, name: variable.name };
        }
    } catch {
        // Variable might not be accessible
    }

    return { id: alias.id, name: 'Unknown' };
}

function rgbToHex(color: { r: number; g: number; b: number; a?: number }): string {
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();

    if (color.a !== undefined && color.a < 1) {
        const a = Math.round(color.a * 255);
        return `${hex}${a.toString(16).padStart(2, '0')}`;
    }

    return hex;
}
