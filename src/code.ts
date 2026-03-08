// ============================================================
// Token Linker v6.9 — Main Plugin Code (Sandbox)
// ============================================================

import {
    UIToPluginMessage,
    PluginToUIMessage,
    SelectionChangedMessage,
    DEFAULT_SETTINGS,
    PluginSettings,
    BindingRequest,
    SettingsProfile,
    ExportData,
} from './types/messages';
import { scanSelection } from './core/scanner';
import { loadVariables, getFilteredVariables, invalidateCache } from './core/variable-loader';
import { matchAll } from './core/matcher';
import { applyBindings } from './core/binder';

// ---- Storage keys ----
var STORAGE_SETTINGS = 'token-linker-settings-v3';
var STORAGE_PROFILES = 'token-linker-profiles-v3';

// ---- Plugin dimensions ----
var PLUGIN_WIDTH = 460;
var PLUGIN_HEIGHT = 680;

// ---- Show UI ----
figma.showUI(__html__, {
    width: PLUGIN_WIDTH,
    height: PLUGIN_HEIGHT,
    themeColors: true,
    title: 'Token Linker',
});

// ---- Storage keys ----
var STORAGE_SETTINGS = 'TOKEN_LINKER_SETTINGS';
var STORAGE_PROFILES = 'TOKEN_LINKER_PROFILES';
var STORAGE_APPROVED = 'TOKEN_LINKER_APPROVED';

// ---- State ----
var currentSettings: PluginSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

// ---- Selection change listener ----
figma.on('selectionchange', function () {
    var sel = figma.currentPage.selection;
    var msg: SelectionChangedMessage = {
        type: 'selection-changed',
        payload: { count: sel.length, hasSelection: sel.length > 0 },
    };
    figma.ui.postMessage(msg);
});

// ---- Handle messages from UI ----
figma.ui.onmessage = function (msg: UIToPluginMessage) {
    handleMessage(msg);
};

async function handleMessage(msg: UIToPluginMessage): Promise<void> {
    try {
        switch (msg.type) {
            case 'ui-ready': await handleUIReady(); break;
            case 'load-settings': await handleLoadSettings(); break;
            case 'save-settings': await handleSaveSettings(msg.payload.settings); break;
            case 'scan-selection': await handleScanSelection(); break;
            case 'load-variables': await handleLoadVariables(); break;
            case 'apply-bindings': await handleApplyBindings(msg.payload.bindings); break;
            case 'apply-single-binding': await handleSingleBinding(msg.payload.binding); break;
            case 'save-profile': await handleSaveProfile(msg.payload.name, msg.payload.settings); break;
            case 'load-profile': await handleLoadProfile(msg.payload.name); break;
            case 'delete-profile': await handleDeleteProfile(msg.payload.name); break;
            case 'delete-all-profiles': await handleDeleteAllProfiles(); break;
            case 'get-profiles': await handleGetProfiles(); break;
            case 'import-settings': await handleImportSettings(msg.payload.data); break;
            case 'export-settings': await handleExportSettings(); break;
            case 'import-profiles': await handleImportProfiles(msg.payload.profiles); break;
            case 'export-profiles': await handleExportProfiles(); break;
            case 'clear-settings': await handleClearSettings(); break;
            case 'clear-profiles': await handleDeleteAllProfiles(); break;
            case 'focus-node': await handleFocusNode(msg.payload.nodeId); break;
            case 'save-approved': await handleSaveApproved(msg.payload.approved); break;
            case 'load-approved': await handleLoadApproved(); break;
            default:
                console.warn('[Token Linker] Unknown:', (msg as any).type);
        }
    } catch (error) {
        var errorMessage = error instanceof Error ? error.message : String(error);
        sendToUI({ type: 'error', payload: { message: 'Plugin error', details: errorMessage } });
    }
}

// ============================================================
// Settings & Init
// ============================================================

async function handleUIReady(): Promise<void> {
    var sel = figma.currentPage.selection;
    sendToUI({ type: 'selection-changed', payload: { count: sel.length, hasSelection: sel.length > 0 } });
    await handleLoadSettings();
    await handleGetProfiles();
    await handleLoadApproved();
}

async function handleLoadSettings(): Promise<void> {
    var stored = await figma.clientStorage.getAsync(STORAGE_SETTINGS);
    if (stored) {
        currentSettings = Object.assign({}, DEFAULT_SETTINGS, stored);
    }
    sendToUI({ type: 'settings-loaded', payload: { settings: currentSettings } });
}

async function handleSaveSettings(settings: PluginSettings): Promise<void> {
    currentSettings = JSON.parse(JSON.stringify(settings));
    await figma.clientStorage.setAsync(STORAGE_SETTINGS, currentSettings);
    sendToUI({ type: 'settings-loaded', payload: { settings: currentSettings } });
}

async function handleClearSettings(): Promise<void> {
    currentSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    await figma.clientStorage.setAsync(STORAGE_SETTINGS, currentSettings);
    sendToUI({ type: 'settings-loaded', payload: { settings: currentSettings } });
    sendToUI({ type: 'info', payload: { message: 'Settings reset to defaults' } });
}

async function handleLoadApproved(): Promise<void> {
    var stored = await figma.clientStorage.getAsync(STORAGE_APPROVED);
    var target = stored || {};
    sendToUI({ type: 'approved-loaded', payload: { approved: target } });
}

async function handleSaveApproved(approved: Record<string, string[]>): Promise<void> {
    await figma.clientStorage.setAsync(STORAGE_APPROVED, approved);
}

// ============================================================
// Scan & Match
// ============================================================

async function handleScanSelection(): Promise<void> {
    var selection = figma.currentPage.selection;
    if (selection.length === 0) {
        sendToUI({ type: 'error', payload: { message: 'Nothing selected' } });
        return;
    }

    var scannedData = await scanSelection(selection, currentSettings);
    var totalProperties = 0;
    for (var i = 0; i < scannedData.length; i++) {
        totalProperties += scannedData[i].properties.length;
    }

    sendToUI({
        type: 'selection-scanned',
        payload: { properties: scannedData, totalNodes: scannedData.length, totalProperties: totalProperties },
    });

    var result = await loadVariables(currentSettings);
    var filteredVars = getFilteredVariables(result.variables, currentSettings);

    if (filteredVars.length === 0) {
        sendToUI({ type: 'error', payload: { message: 'No variables available', details: 'Check variable filters in settings.' } });
        return;
    }

    var matchResults = matchAll(scannedData, filteredVars, currentSettings);
    sendToUI({ type: 'match-results', payload: { matches: matchResults } });
}

async function handleLoadVariables(): Promise<void> {
    invalidateCache();
    var result = await loadVariables(currentSettings);
    sendToUI({ type: 'variables-loaded', payload: { collections: result.collections, totalVariables: result.totalVariables } });
}

// ============================================================
// Focus Node (v6.0)
// ============================================================

async function handleFocusNode(nodeId: string): Promise<void> {
    var node = await figma.getNodeByIdAsync(nodeId) as SceneNode | null;
    if (!node) {
        sendToUI({ type: 'error', payload: { message: 'Node not found on canvas' } });
        return;
    }
    figma.currentPage.selection = [node];
    if (currentSettings.zoomToNode) {
        figma.viewport.scrollAndZoomIntoView([node]);
    }
}

// ============================================================
// Bindings
// ============================================================

async function handleApplyBindings(bindings: BindingRequest[]): Promise<void> {
    if (bindings.length === 0) {
        sendToUI({ type: 'error', payload: { message: 'No bindings to apply' } });
        return;
    }
    var result = await applyBindings(bindings);
    sendToUI({ type: 'bindings-applied', payload: { results: result.results, summary: result.summary } });
}

async function handleSingleBinding(binding: BindingRequest): Promise<void> {
    var result = await applyBindings([binding]);
    var success = result.summary.applied > 0;
    sendToUI({
        type: 'single-binding-applied',
        payload: {
            propertyId: binding.propertyId,
            success: success,
            error: success ? undefined : (result.results[0] ? result.results[0].error : 'Unknown error'),
        },
    });
}

// ============================================================
// Profiles
// ============================================================

async function getProfiles(): Promise<SettingsProfile[]> {
    var stored = await figma.clientStorage.getAsync(STORAGE_PROFILES);
    return Array.isArray(stored) ? stored : [];
}

async function saveProfiles(profiles: SettingsProfile[]): Promise<void> {
    await figma.clientStorage.setAsync(STORAGE_PROFILES, profiles);
}

async function handleGetProfiles(): Promise<void> {
    var profiles = await getProfiles();
    sendToUI({ type: 'profiles-list', payload: { profiles: profiles } });
}

async function handleSaveProfile(name: string, settings: PluginSettings): Promise<void> {
    var profiles = await getProfiles();
    var existingIdx = -1;
    for (var i = 0; i < profiles.length; i++) {
        if (profiles[i].name === name) { existingIdx = i; break; }
    }

    var profile: SettingsProfile = {
        name: name,
        settings: JSON.parse(JSON.stringify(settings)),
        createdAt: Date.now(),
    };

    if (existingIdx >= 0) {
        profiles[existingIdx] = profile;
    } else {
        profiles.push(profile);
    }

    await saveProfiles(profiles);
    sendToUI({ type: 'profiles-list', payload: { profiles: profiles } });
    sendToUI({ type: 'info', payload: { message: 'Profile "' + name + '" saved' } });
}

async function handleLoadProfile(name: string): Promise<void> {
    var profiles = await getProfiles();
    for (var i = 0; i < profiles.length; i++) {
        if (profiles[i].name === name) {
            currentSettings = JSON.parse(JSON.stringify(profiles[i].settings));
            // Ensure new fields exist
            currentSettings = Object.assign({}, DEFAULT_SETTINGS, currentSettings);
            await figma.clientStorage.setAsync(STORAGE_SETTINGS, currentSettings);
            sendToUI({ type: 'settings-loaded', payload: { settings: currentSettings } });
            sendToUI({ type: 'info', payload: { message: 'Profile "' + name + '" loaded' } });
            return;
        }
    }
    sendToUI({ type: 'error', payload: { message: 'Profile not found' } });
}

async function handleDeleteProfile(name: string): Promise<void> {
    var profiles = await getProfiles();
    var filtered: SettingsProfile[] = [];
    for (var i = 0; i < profiles.length; i++) {
        if (profiles[i].name !== name) filtered.push(profiles[i]);
    }
    await saveProfiles(filtered);
    sendToUI({ type: 'profiles-list', payload: { profiles: filtered } });
    sendToUI({ type: 'info', payload: { message: 'Profile "' + name + '" deleted' } });
}

async function handleDeleteAllProfiles(): Promise<void> {
    await saveProfiles([]);
    sendToUI({ type: 'profiles-list', payload: { profiles: [] } });
    sendToUI({ type: 'info', payload: { message: 'All profiles deleted' } });
}

// ============================================================
// Import / Export
// ============================================================

async function handleExportSettings(): Promise<void> {
    var profiles = await getProfiles();
    var data: ExportData = {
        version: '6.0',
        exportedAt: Date.now(),
        settings: JSON.parse(JSON.stringify(currentSettings)),
        profiles: profiles,
    };
    sendToUI({
        type: 'export-data',
        payload: { data: data, filename: 'token-linker-settings.json' },
    });
}

async function handleImportSettings(data: ExportData): Promise<void> {
    if (data.settings) {
        currentSettings = Object.assign({}, DEFAULT_SETTINGS, data.settings);
        await figma.clientStorage.setAsync(STORAGE_SETTINGS, currentSettings);
        sendToUI({ type: 'settings-loaded', payload: { settings: currentSettings } });
    }

    if (data.profiles && data.profiles.length > 0) {
        var existing = await getProfiles();
        // Merge: imported profiles overwrite by name
        for (var i = 0; i < data.profiles.length; i++) {
            var imported = data.profiles[i];
            var foundIdx = -1;
            for (var j = 0; j < existing.length; j++) {
                if (existing[j].name === imported.name) { foundIdx = j; break; }
            }
            if (foundIdx >= 0) {
                existing[foundIdx] = imported;
            } else {
                existing.push(imported);
            }
        }
        await saveProfiles(existing);
        sendToUI({ type: 'profiles-list', payload: { profiles: existing } });
    }

    sendToUI({ type: 'info', payload: { message: 'Settings imported' } });
}

async function handleExportProfiles(): Promise<void> {
    var profiles = await getProfiles();
    sendToUI({
        type: 'export-profiles-data',
        payload: { profiles: profiles, filename: 'token-linker-profiles.json' },
    });
}

async function handleImportProfiles(imported: SettingsProfile[]): Promise<void> {
    var existing = await getProfiles();
    for (var i = 0; i < imported.length; i++) {
        var foundIdx = -1;
        for (var j = 0; j < existing.length; j++) {
            if (existing[j].name === imported[i].name) { foundIdx = j; break; }
        }
        if (foundIdx >= 0) {
            existing[foundIdx] = imported[i];
        } else {
            existing.push(imported[i]);
        }
    }
    await saveProfiles(existing);
    sendToUI({ type: 'profiles-list', payload: { profiles: existing } });
    sendToUI({ type: 'info', payload: { message: 'Profiles imported (' + imported.length + ')' } });
}

// ---- Utility ----
function sendToUI(msg: PluginToUIMessage): void {
    figma.ui.postMessage(msg);
}
