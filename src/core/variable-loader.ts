// ============================================================
// Variable Loader — Loads, organizes, and filters Figma variables
// ============================================================

import {
    CollectionInfo,
    GroupInfo,
    VariableInfo,
    ColorValue,
    PluginSettings,
} from '../types/messages';

/**
 * Cached variables data
 */
let cachedCollections: CollectionInfo[] = [];
let cachedVariables: VariableInfo[] = [];
let cacheTimestamp = 0;
let cachedModes: Record<string, string> = {};
const CACHE_TTL = 30000; // 30 seconds

/**
 * Load all local variable collections and their variables.
 * Builds a hierarchical tree of collections → groups → variables.
 */
export async function loadVariables(settings: PluginSettings): Promise<{
    collections: CollectionInfo[];
    variables: VariableInfo[];
    totalVariables: number;
}> {
    // Return cache if fresh enough and modes haven't changed
    const now = Date.now();
    const modesStringified = JSON.stringify(settings.collectionModes || {});
    const cachedModesStr = JSON.stringify(cachedModes);

    if (cachedCollections.length > 0 && now - cacheTimestamp < CACHE_TTL && modesStringified === cachedModesStr) {
        return {
            collections: cachedCollections,
            variables: cachedVariables,
            totalVariables: cachedVariables.length,
        };
    }

    const collections: CollectionInfo[] = [];
    const allVariables: VariableInfo[] = [];

    // Get all local variable collections
    const varCollections = await figma.variables.getLocalVariableCollectionsAsync();

    for (const collection of varCollections) {
        const collectionVars: VariableInfo[] = [];
        const groupMap = new Map<string, GroupInfo>();

        // Get all variables in this collection
        for (const varId of collection.variableIds) {
            const variable = await figma.variables.getVariableByIdAsync(varId);
            if (!variable) continue;

            // Get the resolved value for the user-selected mode (or default mode)
            const availableModes = collection.modes;
            let selectedModeId = settings.collectionModes?.[collection.id];

            // If user selected mode isn't found, fallback to the first available modes
            if (!availableModes.find(m => m.modeId === selectedModeId)) {
                selectedModeId = availableModes[0]?.modeId;
            }

            if (!selectedModeId) continue;

            let rawValue = variable.valuesByMode[selectedModeId];
            if (rawValue === undefined) continue;

            // Resolve alias variables to their actual values
            let safeGuard = 0;
            while (isVariableAlias(rawValue) && safeGuard < 10) {
                const aliasId = (rawValue as VariableAlias).id;
                const aliasVar = await figma.variables.getVariableByIdAsync(aliasId);
                if (!aliasVar) break;

                // Try to resolve in the same mode if possible, else use its first mode
                const modeKeys = Object.keys(aliasVar.valuesByMode);
                if (modeKeys.length === 0) break;

                rawValue = aliasVar.valuesByMode[selectedModeId] ?? aliasVar.valuesByMode[modeKeys[0]];
                safeGuard++;
            }

            if (isVariableAlias(rawValue) || rawValue === undefined) continue;

            const resolvedType = variable.resolvedType;
            const scopes = variable.scopes || [];

            const varInfo = createVariableInfo(variable, collection, rawValue, resolvedType, scopes);
            if (varInfo) {
                collectionVars.push(varInfo);
                allVariables.push(varInfo);

                // Build group tree from variable name
                const groupPath = getGroupPath(variable.name);
                if (groupPath) {
                    ensureGroupExists(groupMap, groupPath);
                }
            }
        }

        // Build group tree
        const rootGroups = buildGroupTree(groupMap, collectionVars);

        collections.push({
            id: collection.id,
            name: collection.name,
            groups: rootGroups,
            variableCount: collectionVars.length,
            modes: collection.modes.map(m => ({ id: m.modeId, name: m.name })),
        });
    }

    // Update cache
    cachedCollections = collections;
    cachedVariables = allVariables;
    cacheTimestamp = now;
    cachedModes = settings.collectionModes || {};

    return {
        collections,
        variables: allVariables,
        totalVariables: allVariables.length,
    };
}

/**
 * Get filtered variables based on user settings
 */
export function getFilteredVariables(
    variables: VariableInfo[],
    settings: PluginSettings
): VariableInfo[] {
    return variables.filter((v) => {
        // Check collection filter
        if (settings.enabledCollections.length > 0) {
            if (!settings.enabledCollections.includes(v.collectionId)) {
                return false;
            }
        }

        // Check group exclusion
        if (settings.disabledGroups.length > 0) {
            for (const disabledPath of settings.disabledGroups) {
                if (v.groupPath.startsWith(disabledPath)) {
                    return false;
                }
            }
        }

        // Variable include filter (full name path)
        if (settings.varIncludeFilter) {
            if (!matchesVarFilter(v.name, settings.varIncludeFilter)) {
                return false;
            }
        }

        // Variable exclude filter (full name path)
        if (settings.varExcludeFilter) {
            if (matchesVarFilter(v.name, settings.varExcludeFilter)) {
                return false;
            }
        }

        return true;
    });
}

/**
 * Check if a variable name matches a filter pattern.
 * Supports /regex/flags or comma-separated basic text.
 */
function matchesVarFilter(name: string, filter: string): boolean {
    if (!filter) return false;
    const trimmedFilter = filter.trim();

    // Check if the entire filter is a regex (e.g., /button/i)
    if (trimmedFilter.startsWith('/') && trimmedFilter.lastIndexOf('/') > 0) {
        try {
            const lastSlash = trimmedFilter.lastIndexOf('/');
            const regexBody = trimmedFilter.slice(1, lastSlash);
            const flags = trimmedFilter.slice(lastSlash + 1) || 'i';
            const regex = new RegExp(regexBody, flags);
            return regex.test(name);
        } catch {
            // Invalid regex, fall through to simple contains
        }
    }

    // Simple contains (comma-separated, case-insensitive)
    const parts = filter.split(',').map(p => p.trim()).filter(Boolean);
    const nameLower = name.toLowerCase();

    for (let i = 0; i < parts.length; i++) {
        if (nameLower.includes(parts[i].toLowerCase())) return true;
    }

    return false;
}

/**
 * Invalidate the cache to force a fresh load
 */
export function invalidateCache(): void {
    cachedCollections = [];
    cachedVariables = [];
    cacheTimestamp = 0;
}

// ============================================================
// Helper functions
// ============================================================

function isVariableAlias(value: any): boolean {
    return value && typeof value === 'object' && value.type === 'VARIABLE_ALIAS';
}

function createVariableInfo(
    variable: Variable,
    collection: VariableCollection,
    rawValue: any,
    resolvedType: VariableResolvedDataType,
    scopes: string[]
): VariableInfo | null {
    const groupPath = getGroupPath(variable.name);
    const baseInfo = {
        id: variable.id,
        name: variable.name,
        collectionId: collection.id,
        collectionName: collection.name,
        groupPath,
        scopes,
    };

    switch (resolvedType) {
        case 'COLOR': {
            const color = rawValue as RGBA;
            const value: ColorValue = {
                r: color.r,
                g: color.g,
                b: color.b,
                a: color.a ?? 1,
            };
            return {
                ...baseInfo,
                resolvedType: 'COLOR',
                value,
                displayValue: rgbToHex(value),
            };
        }

        case 'FLOAT': {
            const num = rawValue as number;
            return {
                ...baseInfo,
                resolvedType: 'FLOAT',
                value: num,
                displayValue: `${num}`,
            };
        }

        case 'STRING': {
            return {
                ...baseInfo,
                resolvedType: 'STRING',
                value: 0, // Strings don't have a numeric value
                displayValue: String(rawValue),
            };
        }

        case 'BOOLEAN': {
            return null; // We don't match boolean variables
        }

        default:
            return null;
    }
}

/**
 * Extract group path from variable name.
 * e.g. "colors/brand/primary" → "colors/brand"
 */
function getGroupPath(name: string): string {
    const parts = name.split('/');
    if (parts.length <= 1) return '';
    return parts.slice(0, -1).join('/');
}

/**
 * Ensure all ancestor groups exist in the map
 */
function ensureGroupExists(groupMap: Map<string, GroupInfo>, path: string): void {
    const parts = path.split('/');
    let accumulated = '';

    for (let i = 0; i < parts.length; i++) {
        accumulated = i === 0 ? parts[i] : `${accumulated}/${parts[i]}`;

        if (!groupMap.has(accumulated)) {
            groupMap.set(accumulated, {
                path: accumulated,
                name: parts[i],
                depth: i,
                variableCount: 0,
                children: [],
            });
        }
    }
}

/**
 * Build hierarchical group tree and count variables per group
 */
function buildGroupTree(
    groupMap: Map<string, GroupInfo>,
    variables: VariableInfo[]
): GroupInfo[] {
    // Count variables per group
    for (const v of variables) {
        const groupPath = v.groupPath;
        if (!groupPath) continue;

        // Count in this group and all ancestors
        const parts = groupPath.split('/');
        let accumulated = '';
        for (let i = 0; i < parts.length; i++) {
            accumulated = i === 0 ? parts[i] : `${accumulated}/${parts[i]}`;
            const group = groupMap.get(accumulated);
            if (group) {
                group.variableCount++;
            }
        }
    }

    // Build parent-child relationships
    const rootGroups: GroupInfo[] = [];

    for (const [path, group] of groupMap) {
        const parentPath = path.includes('/') ? path.substring(0, path.lastIndexOf('/')) : null;

        if (parentPath && groupMap.has(parentPath)) {
            groupMap.get(parentPath)!.children.push(group);
        } else {
            rootGroups.push(group);
        }
    }

    return rootGroups;
}

/**
 * Convert Figma RGB (0-1 range) to hex string
 */
function rgbToHex(color: ColorValue): string {
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}
