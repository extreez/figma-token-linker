// ============================================================
// Token Linker v3.0 — Type Definitions
// ============================================================

// ---------- Property Categories ----------
export type PropertyCategory =
    | 'color'
    | 'spacing'
    | 'size'
    | 'radius'
    | 'opacity'
    | 'stroke'
    | 'effect'
    | 'typography';

export const ALL_CATEGORIES: PropertyCategory[] = [
    'color', 'spacing', 'size', 'radius', 'opacity', 'stroke', 'effect', 'typography',
];

// ---------- Color ----------
export interface ColorValue {
    r: number;
    g: number;
    b: number;
    a?: number;
}

// ---------- Extracted Property ----------
export interface ExtractedProperty {
    id: string;
    field: string;
    category: PropertyCategory;
    label: string;
    value: ColorValue | number;
    displayValue: string;
    isBound: boolean;
    boundVariableId?: string;
    boundVariableName?: string;
    expectedScopes?: string[]; // scopes required for this property (e.g. TEXT_FILL, CORNER_RADIUS)
}

// ---------- Extracted Node Data ----------
export interface ExtractedNodeData {
    nodeId: string;
    nodeName: string;
    nodeType: string;
    layerPath: string;
    properties: ExtractedProperty[];
}

// ---------- Variable Info ----------
export interface VariableInfo {
    id: string;
    name: string;
    collectionId: string;
    collectionName: string;
    groupPath: string;
    resolvedType: 'COLOR' | 'FLOAT' | 'STRING';
    scopes: string[]; // VariableScope[]
    value: ColorValue | number;
    displayValue: string;
}

// ---------- Match Candidate ----------
export interface MatchCandidate {
    variable: VariableInfo;
    confidence: number;
    distance: number;
    distanceLabel: string;
}

// ---------- Property Match ----------
export interface PropertyMatch {
    property: ExtractedProperty;
    candidates: MatchCandidate[];
    bestMatch: MatchCandidate | null;
    autoSelect: boolean;
}

// ---------- Node Match Result ----------
export interface NodeMatchResult {
    nodeId: string;
    nodeName: string;
    nodeType: string;
    layerPath: string;
    matches: PropertyMatch[];
}

// ---------- Binding ----------
export interface BindingRequest {
    nodeId: string;
    propertyId: string;
    field: string;
    variableId: string;
    category: PropertyCategory;
}

export interface BindingResult {
    request: BindingRequest;
    success: boolean;
    error?: string;
}

export interface BindingSummary {
    total: number;
    applied: number;
    skipped: number;
    errors: number;
}

// ---------- Collection & Group ----------
export interface CollectionInfo {
    id: string;
    name: string;
    groups: GroupInfo[];
    variableCount: number;
    modes: { id: string; name: string }[];
}

export interface GroupInfo {
    path: string;
    name: string;
    depth: number;
    variableCount: number;
    children: GroupInfo[];
}

// ---------- Profile ----------
export interface SettingsProfile {
    name: string;
    settings: PluginSettings;
    createdAt: number;
}

// ---------- Plugin Settings v3.1 ----------
export interface PluginSettings {
    // Language
    language: 'ru' | 'en';

    // Matching thresholds
    minConfidence: number;
    maxColorDeltaE: number;
    maxNumberDiffPercent: number;
    topCandidates: number;

    // Opacity — special near-1.0 rule
    forceOpacityMatch: boolean;
    opacitySearchRange: number; // slider 0..0.5, search radius around object opacity

    // Binding behavior
    onlyUnbound: boolean;
    overwriteBindings: boolean;

    // Property category toggles
    enabledCategories: PropertyCategory[];

    // Node filtering
    ignoreComponents: boolean;
    ignoreInstances: boolean;
    nodeIncludeFilter: string;
    nodeExcludeFilter: string;
    nodePathIncludeFilter: string;
    nodePathExcludeFilter: string;

    // Variable filtering
    enabledCollections: string[];
    disabledGroups: string[];
    varIncludeFilter: string;
    varExcludeFilter: string;

    // Preview filter
    hideExactMatches: boolean;
    hideAboveConfidence: number;

    // Advanced 
    useScopes: boolean;
    collectionModes: Record<string, string>;

    // Preferences (v6.0)
    zoomToNode: boolean;
    persistApproved: boolean;
    colorFormat: 'hex' | 'rgb' | 'hsl';

    // Review mode (v7.0)
    applyButtonStyle: 'full' | 'short' | 'icons' | 'dropdown';
    headerElements: {
        progressBar: boolean;
        approveBtn: boolean;
        applyAllBtn: boolean;
        applySelectedBtn: boolean;
        counter: boolean;
    };
    reviewMode: boolean;
    applyMode: 'selected' | 'approved';
}

export const DEFAULT_SETTINGS: PluginSettings = {
    language: 'en',
    minConfidence: 95,
    maxColorDeltaE: 3,
    maxNumberDiffPercent: 5,
    topCandidates: 3,
    forceOpacityMatch: false,
    opacitySearchRange: 0.1,
    onlyUnbound: true,
    overwriteBindings: false,
    enabledCategories: [...ALL_CATEGORIES],
    ignoreComponents: false,
    ignoreInstances: false,
    nodeIncludeFilter: '',
    nodeExcludeFilter: '',
    nodePathIncludeFilter: '',
    nodePathExcludeFilter: '',
    enabledCollections: [],
    disabledGroups: [],
    varIncludeFilter: '',
    varExcludeFilter: '',
    hideExactMatches: false,
    hideAboveConfidence: 100,
    useScopes: true,
    collectionModes: {},
    zoomToNode: true,
    persistApproved: false,
    colorFormat: 'hex',
    applyButtonStyle: 'full',
    headerElements: {
        progressBar: false,
        approveBtn: false,
        applyAllBtn: false,
        applySelectedBtn: false,
        counter: true,
    },
    reviewMode: false,
    applyMode: 'selected',
};

// ---------- Messages: UI → Plugin ----------
export type UIToPluginMessage =
    | { type: 'ui-ready' }
    | { type: 'load-settings' }
    | { type: 'save-settings'; payload: { settings: PluginSettings } }
    | { type: 'scan-selection' }
    | { type: 'load-variables' }
    | { type: 'apply-bindings'; payload: { bindings: BindingRequest[] } }
    | { type: 'apply-single-binding'; payload: { binding: BindingRequest } }
    // Profile management
    | { type: 'save-profile'; payload: { name: string; settings: PluginSettings } }
    | { type: 'load-profile'; payload: { name: string } }
    | { type: 'delete-profile'; payload: { name: string } }
    | { type: 'delete-all-profiles' }
    | { type: 'get-profiles' }
    // Import/Export (settings arrive from UI via file read)
    | { type: 'import-settings'; payload: { data: ExportData } }
    | { type: 'export-settings' }
    | { type: 'import-profiles'; payload: { profiles: SettingsProfile[] } }
    | { type: 'export-profiles' }
    | { type: 'clear-settings' }
    | { type: 'clear-profiles' }
    | { type: 'focus-node'; payload: { nodeId: string } }
    | { type: 'save-approved'; payload: { approved: Record<string, string[]> } }
    | { type: 'load-approved' };

// ---------- Messages: Plugin → UI ----------
export type PluginToUIMessage =
    | SelectionChangedMessage
    | { type: 'settings-loaded'; payload: { settings: PluginSettings } }
    | { type: 'selection-scanned'; payload: { properties: ExtractedNodeData[]; totalNodes: number; totalProperties: number } }
    | { type: 'variables-loaded'; payload: { collections: CollectionInfo[]; totalVariables: number } }
    | { type: 'match-results'; payload: { matches: NodeMatchResult[] } }
    | { type: 'bindings-applied'; payload: { results: BindingResult[]; summary: BindingSummary } }
    | { type: 'single-binding-applied'; payload: { propertyId: string; success: boolean; error?: string } }
    | { type: 'profiles-list'; payload: { profiles: SettingsProfile[] } }
    | { type: 'export-data'; payload: { data: ExportData; filename: string } }
    | { type: 'export-profiles-data'; payload: { profiles: SettingsProfile[]; filename: string } }
    | { type: 'error'; payload: { message: string; details?: string } }
    | { type: 'info'; payload: { message: string } }
    | { type: 'approved-loaded'; payload: { approved: Record<string, string[]> } };

export interface SelectionChangedMessage {
    type: 'selection-changed';
    payload: {
        count: number;
        hasSelection: boolean;
    };
}

// ---------- Export/Import Data Format ----------
export interface ExportData {
    version: string;
    exportedAt: number;
    profileName?: string;
    settings: PluginSettings;
    profiles?: SettingsProfile[];
}
