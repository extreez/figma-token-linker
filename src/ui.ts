// ============================================================
// Token Linker v3.3 — UI Logic
// ============================================================

import {
    PluginToUIMessage,
    PluginSettings,
    DEFAULT_SETTINGS,
    ALL_CATEGORIES,
    PropertyCategory,
    NodeMatchResult,
    PropertyMatch,
    BindingRequest,
    BindingSummary,
    CollectionInfo,
    GroupInfo,
    SettingsProfile,
    ExportData,
} from './types/messages';
import { t, setLocale, getLocale, Locale } from './i18n';

// ---- State ----
var settings: PluginSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
var matchResults: NodeMatchResult[] = [];
var selectedBindings: Map<string, { nodeId: string; field: string; variableId: string; category: PropertyCategory }> = new Map();
var hasSelection = false;
var selectionCount = 0;
var profiles: SettingsProfile[] = [];
var appliedProps: Set<string> = new Set();

// ---- DOM helpers ----
function $(id: string): HTMLElement { return document.getElementById(id)!; }
function $input(id: string): HTMLInputElement { return document.getElementById(id) as HTMLInputElement; }

// ---- Init ----
document.addEventListener('DOMContentLoaded', function () {
    setupTabs();
    setupButtons();
    setupSettingsListeners();
    setupPreviewFilter();
    setupLanguageToggle();
    setupToolbar();
    setupProfileSearch();
    setupSectionResets();
    setupSliderInputSync();

    parent.postMessage({ pluginMessage: { type: 'ui-ready' } }, '*');
});

// ---- Message handler ----
window.addEventListener('message', function (event: MessageEvent) {
    var msg = event.data.pluginMessage as PluginToUIMessage;
    if (!msg) return;

    switch (msg.type) {
        case 'selection-changed':
            hasSelection = msg.payload.hasSelection;
            selectionCount = msg.payload.count;
            updateSelectionBar(msg.payload.count, msg.payload.hasSelection);
            break;
        case 'settings-loaded':
            settings = msg.payload.settings;
            setLocale(settings.language || 'en');
            applySettingsToUI();
            updateAllI18n();
            break;
        case 'selection-scanned':
            break;
        case 'match-results':
            matchResults = msg.payload.matches;
            appliedProps.clear();
            renderMatchResults();
            showToast('success', t('toast.matches_found', { count: countTotalMatches() }));
            break;
        case 'variables-loaded':
            renderCollectionsTree(msg.payload.collections);
            showToast('info', t('toast.vars_loaded', { count: msg.payload.totalVariables, cols: msg.payload.collections.length }));
            break;
        case 'bindings-applied':
            renderReport(msg.payload.summary);
            showToast(msg.payload.summary.errors > 0 ? 'warning' : 'success',
                t('toast.applied', { applied: msg.payload.summary.applied, errors: msg.payload.summary.errors }));
            switchToTab('report');
            break;
        case 'single-binding-applied':
            handleSingleBindingResult(msg.payload.propertyId, msg.payload.success, msg.payload.error);
            break;
        case 'profiles-list':
            profiles = msg.payload.profiles;
            renderProfilesList();
            break;
        case 'export-data':
            triggerDownload(JSON.stringify(msg.payload.data, null, 2), msg.payload.filename);
            break;
        case 'export-profiles-data':
            triggerDownload(JSON.stringify(msg.payload.profiles, null, 2), msg.payload.filename);
            break;
        case 'error':
            showToast('error', msg.payload.message);
            break;
        case 'info':
            showToast('success', msg.payload.message);
            break;
    }
});

// ============================================================
// TABS
// ============================================================

function setupTabs(): void {
    document.querySelectorAll('.tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
            var tabName = (tab as HTMLElement).getAttribute('data-tab');
            if (tabName) switchToTab(tabName);
        });
    });
}

function switchToTab(tabName: string): void {
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('tab--active'); });
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.remove('tab-panel--active'); });
    var activeTab = document.querySelector('[data-tab="' + tabName + '"]');
    var activePanel = $('panel-' + tabName);
    if (activeTab) activeTab.classList.add('tab--active');
    if (activePanel) activePanel.classList.add('tab-panel--active');
}

// ============================================================
// BUTTONS
// ============================================================

function setupButtons(): void {
    $('btn-scan').addEventListener('click', doScan);
    $('btn-scan-empty').addEventListener('click', doScan);
    $('btn-apply-all').addEventListener('click', doApply);
    $('btn-reload-vars').addEventListener('click', function () {
        sendMessage({ type: 'load-variables' });
    });

    document.querySelectorAll('.regex-hint-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            showRegexHintModal();
        });
    });
}

function doScan(): void {
    saveSettings();
    sendMessage({ type: 'scan-selection' });
}

function doApply(): void {
    var bindings: BindingRequest[] = [];
    selectedBindings.forEach(function (val, key) {
        bindings.push({ nodeId: val.nodeId, propertyId: key, field: val.field, variableId: val.variableId, category: val.category });
    });
    if (bindings.length === 0) { showToast('warning', t('toast.no_bindings')); return; }
    sendMessage({ type: 'apply-bindings', payload: { bindings: bindings } });
}

// ============================================================
// SELECTION BAR
// ============================================================

function updateSelectionBar(count: number, hasSel: boolean): void {
    var dot = $('selection-dot');
    var text = $('selection-text');
    var btnScan = $('btn-scan') as HTMLButtonElement;
    var btnScanEmpty = $('btn-scan-empty') as HTMLButtonElement;

    if (hasSel) {
        dot.classList.add('selection-bar__dot--active');
        text.innerHTML = '<strong>' + count + '</strong> ' + (getLocale() === 'ru'
            ? (count === 1 ? 'элемент' : count < 5 ? 'элемента' : 'элементов')
            : (count === 1 ? 'element' : 'elements'));
        btnScan.disabled = false;
        btnScanEmpty.disabled = false;
    } else {
        dot.classList.remove('selection-bar__dot--active');
        text.textContent = t('selection.none');
        btnScan.disabled = true;
        btnScanEmpty.disabled = true;
    }
}

// ============================================================
// I18N
// ============================================================

function setupLanguageToggle(): void {
    $('btn-lang').addEventListener('click', function () {
        var newLang: Locale = getLocale() === 'en' ? 'ru' : 'en';
        setLocale(newLang);
        settings.language = newLang;
        saveSettings();
        updateAllI18n();
        updateSelectionBar(selectionCount, hasSelection);
        if (matchResults.length > 0) renderMatchResults();
        renderProfilesList();
    });
}

function updateAllI18n(): void {
    $('btn-lang').textContent = getLocale() === 'en' ? 'EN' : 'RU';
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        var key = el.getAttribute('data-i18n');
        if (key) (el as HTMLElement).textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
        var key = el.getAttribute('data-i18n-placeholder');
        if (key) (el as HTMLInputElement).placeholder = t(key);
    });
    $('btn-save-profile').title = t('toolbar.save_profile');
    $('btn-import-settings').title = t('toolbar.import_settings');
    $('btn-export-settings').title = t('toolbar.export_settings');
    $('btn-import-profiles').title = t('toolbar.import_profiles');
    $('btn-export-profiles').title = t('toolbar.export_profiles');
    $('btn-clear-settings').title = t('toolbar.clear_settings');
    $('btn-clear-profiles').title = t('toolbar.clear_profiles');
    updateApplyButton();
}

// ============================================================
// SLIDER ↔ INPUT SYNC
// ============================================================

function setupSliderInputSync(): void {
    var pairs = [
        { slider: 'setting-min-confidence', input: 'input-min-confidence' },
        { slider: 'setting-max-delta-e', input: 'input-max-delta-e' },
        { slider: 'setting-max-number-diff', input: 'input-max-number-diff' },
        { slider: 'setting-opacity-range', input: 'input-opacity-range' },
    ];

    pairs.forEach(function (pair) {
        var slider = $input(pair.slider);
        var numberInput = $input(pair.input);

        slider.addEventListener('input', function () {
            numberInput.value = slider.value;
        });
        slider.addEventListener('change', function () {
            numberInput.value = slider.value;
            saveSettings();
        });

        numberInput.addEventListener('input', function () {
            slider.value = numberInput.value;
        });
        numberInput.addEventListener('change', function () {
            slider.value = numberInput.value;
            saveSettings();
        });
    });

    // Toggle visibility of opacity search range row
    $input('setting-force-opacity').addEventListener('change', function () {
        var rangeRow = $('opacity-range-row');
        rangeRow.style.display = $input('setting-force-opacity').checked ? '' : 'none';
        saveSettings();
    });
}

// ============================================================
// SECTION RESETS
// ============================================================

function setupSectionResets(): void {
    document.querySelectorAll('.section-reset-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            var resetType = (btn as HTMLElement).getAttribute('data-reset');
            resetSection(resetType!);
        });
    });
}

function resetSection(section: string): void {
    var def = DEFAULT_SETTINGS;
    switch (section) {
        case 'categories':
            settings.enabledCategories = def.enabledCategories.slice();
            renderCategoriesCheckboxes();
            break;
        case 'thresholds':
            settings.minConfidence = def.minConfidence;
            settings.maxColorDeltaE = def.maxColorDeltaE;
            settings.maxNumberDiffPercent = def.maxNumberDiffPercent;
            settings.forceOpacityMatch = def.forceOpacityMatch;
            settings.opacitySearchRange = def.opacitySearchRange;
            applyThresholdsToUI();
            break;
        case 'behavior':
            settings.onlyUnbound = def.onlyUnbound;
            settings.overwriteBindings = def.overwriteBindings;
            settings.ignoreComponents = def.ignoreComponents;
            settings.ignoreInstances = def.ignoreInstances;
            $input('setting-only-unbound').checked = def.onlyUnbound;
            $input('setting-overwrite').checked = def.overwriteBindings;
            $input('setting-ignore-components').checked = def.ignoreComponents;
            $input('setting-ignore-instances').checked = def.ignoreInstances;
            break;
        case 'node-filter':
            settings.nodeIncludeFilter = '';
            settings.nodeExcludeFilter = '';
            $input('setting-node-include').value = '';
            $input('setting-node-exclude').value = '';
            break;
        case 'path-filter':
            settings.nodePathIncludeFilter = '';
            settings.nodePathExcludeFilter = '';
            $input('setting-path-include').value = '';
            $input('setting-path-exclude').value = '';
            break;
        case 'var-filter':
            settings.varIncludeFilter = '';
            settings.varExcludeFilter = '';
            $input('setting-var-include').value = '';
            $input('setting-var-exclude').value = '';
            break;
    }
    saveSettings();
    showToast('info', t('section.reset'));
}

function applyThresholdsToUI(): void {
    $input('setting-min-confidence').value = String(settings.minConfidence);
    $input('input-min-confidence').value = String(settings.minConfidence);
    $input('setting-max-delta-e').value = String(settings.maxColorDeltaE);
    $input('input-max-delta-e').value = String(settings.maxColorDeltaE);
    $input('setting-max-number-diff').value = String(settings.maxNumberDiffPercent);
    $input('input-max-number-diff').value = String(settings.maxNumberDiffPercent);
    $input('setting-force-opacity').checked = settings.forceOpacityMatch;
    $input('setting-opacity-range').value = String(settings.opacitySearchRange || 0.1);
    $input('input-opacity-range').value = String(settings.opacitySearchRange || 0.1);
    $('opacity-range-row').style.display = settings.forceOpacityMatch ? '' : 'none';
}

// ============================================================
// SETTINGS
// ============================================================

function setupSettingsListeners(): void {
    var saveOnChange = ['setting-only-unbound', 'setting-overwrite', 'setting-ignore-components', 'setting-ignore-instances'];
    saveOnChange.forEach(function (id) { $(id).addEventListener('change', function () { saveSettings(); }); });

    var filterInputs = ['setting-node-include', 'setting-node-exclude', 'setting-path-include', 'setting-path-exclude', 'setting-var-include', 'setting-var-exclude'];
    filterInputs.forEach(function (id) { $(id).addEventListener('blur', function () { saveSettings(); }); });
}

function applySettingsToUI(): void {
    // Thresholds
    applyThresholdsToUI();

    // Behavior
    $input('setting-only-unbound').checked = settings.onlyUnbound;
    $input('setting-overwrite').checked = settings.overwriteBindings;
    $input('setting-ignore-components').checked = settings.ignoreComponents;
    $input('setting-ignore-instances').checked = settings.ignoreInstances;

    // Filters
    $input('setting-node-include').value = settings.nodeIncludeFilter;
    $input('setting-node-exclude').value = settings.nodeExcludeFilter;
    $input('setting-path-include').value = settings.nodePathIncludeFilter;
    $input('setting-path-exclude').value = settings.nodePathExcludeFilter;
    $input('setting-var-include').value = settings.varIncludeFilter;
    $input('setting-var-exclude').value = settings.varExcludeFilter;

    // Preview filter
    $input('filter-hide-exact').checked = settings.hideExactMatches;
    $input('filter-hide-above').value = String(settings.hideAboveConfidence);

    renderCategoriesCheckboxes();
}

function saveSettings(): void {
    settings.minConfidence = Number($input('setting-min-confidence').value);
    settings.maxColorDeltaE = Number($input('setting-max-delta-e').value);
    settings.maxNumberDiffPercent = Number($input('setting-max-number-diff').value);
    settings.forceOpacityMatch = $input('setting-force-opacity').checked;
    settings.opacitySearchRange = Number($input('setting-opacity-range').value) || 0.1;
    settings.onlyUnbound = $input('setting-only-unbound').checked;
    settings.overwriteBindings = $input('setting-overwrite').checked;
    settings.ignoreComponents = $input('setting-ignore-components').checked;
    settings.ignoreInstances = $input('setting-ignore-instances').checked;
    settings.nodeIncludeFilter = $input('setting-node-include').value;
    settings.nodeExcludeFilter = $input('setting-node-exclude').value;
    settings.nodePathIncludeFilter = $input('setting-path-include').value;
    settings.nodePathExcludeFilter = $input('setting-path-exclude').value;
    settings.varIncludeFilter = $input('setting-var-include').value;
    settings.varExcludeFilter = $input('setting-var-exclude').value;
    settings.hideExactMatches = $input('filter-hide-exact').checked;
    settings.hideAboveConfidence = Number($input('filter-hide-above').value) || 100;

    var enabledCats: PropertyCategory[] = [];
    ALL_CATEGORIES.forEach(function (cat) {
        var cb = document.getElementById('cat-' + cat) as HTMLInputElement;
        if (cb && cb.checked) enabledCats.push(cat);
    });
    settings.enabledCategories = enabledCats;

    gatherTreeState();
    sendMessage({ type: 'save-settings', payload: { settings: settings } });
}

function gatherTreeState(): void {
    var enabledCollections: string[] = [];
    var disabledGroups: string[] = [];

    document.querySelectorAll('.tree-node__checkbox[data-collection-id]').forEach(function (cb) {
        var input = cb as HTMLInputElement;
        if (input.checked) enabledCollections.push(input.getAttribute('data-collection-id')!);
    });

    document.querySelectorAll('.tree-node__checkbox[data-group-path]').forEach(function (cb) {
        var input = cb as HTMLInputElement;
        if (!input.checked) disabledGroups.push(input.getAttribute('data-group-path')!);
    });

    settings.enabledCollections = enabledCollections;
    settings.disabledGroups = disabledGroups;
}

// ============================================================
// CATEGORIES
// ============================================================

function renderCategoriesCheckboxes(): void {
    var container = $('categories-list');
    var html = '<div class="category-list">';
    ALL_CATEGORIES.forEach(function (cat) {
        var checked = settings.enabledCategories.indexOf(cat) >= 0 ? 'checked' : '';
        html += '<label class="category-item"><input type="checkbox" id="cat-' + cat + '" ' + checked + '><span>' + t('cat.' + cat) + '</span></label>';
    });
    html += '</div>';
    container.innerHTML = html;
    ALL_CATEGORIES.forEach(function (cat) {
        var cb = document.getElementById('cat-' + cat);
        if (cb) cb.addEventListener('change', function () { saveSettings(); });
    });
}

// ============================================================
// PREVIEW FILTER
// ============================================================

function setupPreviewFilter(): void {
    $input('filter-hide-exact').addEventListener('change', function () {
        settings.hideExactMatches = $input('filter-hide-exact').checked;
        saveSettings();
        if (matchResults.length > 0) renderMatchResults();
    });
    $input('filter-hide-above').addEventListener('change', function () {
        settings.hideAboveConfidence = Number($input('filter-hide-above').value) || 100;
        saveSettings();
        if (matchResults.length > 0) renderMatchResults();
    });
}

function shouldShowMatch(match: PropertyMatch): boolean {
    if (!match.bestMatch) return true;
    var conf = match.bestMatch.confidence;
    if (settings.hideExactMatches && conf >= 100) return false;
    if (conf > settings.hideAboveConfidence) return false;
    return true;
}

// ============================================================
// MATCH RESULTS
// ============================================================

function renderMatchResults(): void {
    var previewEmpty = $('preview-empty');
    var previewResults = $('preview-results');
    var matchList = $('match-list');
    var previewFilter = $('preview-filter');

    if (matchResults.length === 0) {
        previewEmpty.classList.remove('hidden');
        previewResults.classList.add('hidden');
        previewFilter.classList.add('hidden');
        $('tab-count-preview').textContent = '0';
        updateApplyButton();
        return;
    }

    previewEmpty.classList.add('hidden');
    previewResults.classList.remove('hidden');
    previewFilter.classList.remove('hidden');

    selectedBindings.clear();
    var html = '';
    var totalVisible = 0;

    for (var i = 0; i < matchResults.length; i++) {
        var node = matchResults[i];
        var visibleMatches: PropertyMatch[] = [];
        for (var j = 0; j < node.matches.length; j++) {
            if (shouldShowMatch(node.matches[j])) visibleMatches.push(node.matches[j]);
        }
        if (visibleMatches.length === 0) continue;
        totalVisible += visibleMatches.length;

        var typeIcon = getNodeTypeIcon(node.nodeType);
        html += '<div class="node-header">';
        html += '<span class="node-header__icon">' + typeIcon + '</span>';
        html += '<span class="node-header__name" title="' + escapeHtml(node.layerPath || node.nodeName) + '">' + escapeHtml(node.nodeName) + '</span>';
        html += '<span class="text-xs text-tertiary">' + visibleMatches.length + '</span>';
        html += '</div>';

        for (var k = 0; k < visibleMatches.length; k++) {
            html += renderMatchCard(node, visibleMatches[k]);
        }
    }

    matchList.innerHTML = html;
    $('tab-count-preview').textContent = String(totalVisible);
    wireMatchCardEvents();
    updateMatchCount();
    updateApplyButton();
}

function renderMatchCard(node: NodeMatchResult, match: PropertyMatch): string {
    var prop = match.property;
    var best = match.bestMatch;
    var propId = prop.id;
    var isApplied = appliedProps.has(propId);
    var checked = (match.autoSelect && best && !isApplied) ? 'checked' : '';
    var confClass = best ? getConfidenceClass(best.confidence) : '';
    var catIcon = getCategoryIcon(prop.category);

    if (match.autoSelect && best && !isApplied) {
        selectedBindings.set(propId, {
            nodeId: node.nodeId, field: prop.field, variableId: best.variable.id, category: prop.category,
        });
    }

    var cardClass = 'match-card' + (isApplied ? ' match-card--applied' : '');
    var html = '<div class="' + cardClass + '" data-prop-id="' + propId + '">';

    // Header row
    html += '<div class="match-card__header">';
    html += '<label class="match-card__checkbox-label">';
    html += '<input type="checkbox" class="match-card__checkbox" data-prop-id="' + propId + '" data-node-id="' + node.nodeId + '" data-field="' + prop.field + '" data-category="' + prop.category + '" ' + checked + (isApplied ? ' disabled' : '') + '>';
    html += '<span class="match-card__prop-label"><span class="match-card__category-icon">' + catIcon + '</span> ' + escapeHtml(prop.label) + '</span>';
    html += '</label>';

    // Instant apply button
    if (best && !isApplied) {
        html += '<button class="match-card__instant-apply" data-prop-id="' + propId + '" data-node-id="' + node.nodeId + '" data-field="' + prop.field + '" data-var-id="' + best.variable.id + '" data-category="' + prop.category + '">' + t('match.apply_now') + '</button>';
    } else if (isApplied) {
        html += '<span class="match-card__instant-apply match-card__instant-apply--done">' + t('match.applied') + '</span>';
    }

    if (best) {
        html += '<div class="confidence ' + confClass + '">';
        html += '<div class="confidence__bar"><div class="confidence__fill" style="width:' + best.confidence + '%"></div></div>';
        html += '<span>' + best.confidence + '%</span>';
        html += '</div>';
    }
    html += '</div>';

    // Body
    if (best) {
        html += '<div class="match-card__body">';
        html += '<div class="match-card__current">';
        if (prop.category === 'color') {
            var c = prop.value as any;
            html += '<div class="match-card__color-preview"><div class="swatch"><div class="swatch__color" style="background:rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + (c.a != null ? c.a : 1) + ')"></div></div><span class="text-xs">' + prop.displayValue + '</span></div>';
        } else {
            html += '<span class="match-card__num-value">' + prop.displayValue + '</span>';
        }
        html += '</div><span class="match-card__arrow">→</span><div class="match-card__target"><div class="match-card__suggestion">';
        if (prop.category === 'color') {
            var tc = best.variable.value as any;
            html += '<div class="swatch"><div class="swatch__color" style="background:rgba(' + Math.round(tc.r * 255) + ',' + Math.round(tc.g * 255) + ',' + Math.round(tc.b * 255) + ',' + (tc.a != null ? tc.a : 1) + ')"></div></div>';
        }
        html += '<div class="match-card__suggestion-info"><span class="match-card__var-name">' + escapeHtml(best.variable.name) + '</span><span class="text-xs text-tertiary">' + best.distanceLabel + '</span></div>';
        html += '</div></div></div>';

        // Alternatives
        if (match.candidates.length > 1) {
            html += '<div class="match-card__alternatives"><select class="match-card__alt-select" data-prop-id="' + propId + '" data-node-id="' + node.nodeId + '" data-field="' + prop.field + '" data-category="' + prop.category + '"' + (isApplied ? ' disabled' : '') + '>';
            html += '<option value="">' + t('match.no_bind') + '</option>';
            for (var ci = 0; ci < match.candidates.length; ci++) {
                var cand = match.candidates[ci];
                var sel = cand.variable.id === best.variable.id ? 'selected' : '';
                html += '<option value="' + cand.variable.id + '" ' + sel + '>' + cand.confidence + '% — ' + escapeHtml(cand.variable.name) + '</option>';
            }
            html += '</select></div>';
        }
    } else {
        html += '<div class="text-xs text-tertiary" style="padding:4px 0">' + prop.displayValue + ' — no match</div>';
    }

    html += '</div>';
    return html;
}

function wireMatchCardEvents(): void {
    document.querySelectorAll('.match-card__checkbox').forEach(function (cb) {
        cb.addEventListener('change', function () {
            var input = cb as HTMLInputElement;
            var propId = input.getAttribute('data-prop-id')!;
            var select = document.querySelector('.match-card__alt-select[data-prop-id="' + propId + '"]') as HTMLSelectElement;
            if (input.checked) {
                var varId = select ? select.value : '';
                if (!varId) {
                    var nr = findNodeByPropId(propId);
                    if (nr && nr.match.bestMatch) varId = nr.match.bestMatch.variable.id;
                }
                if (varId) {
                    selectedBindings.set(propId, {
                        nodeId: input.getAttribute('data-node-id')!, field: input.getAttribute('data-field')!,
                        variableId: varId, category: input.getAttribute('data-category')! as PropertyCategory,
                    });
                }
            } else {
                selectedBindings.delete(propId);
            }
            updateMatchCount();
            updateApplyButton();
        });
    });

    document.querySelectorAll('.match-card__alt-select').forEach(function (sel) {
        sel.addEventListener('change', function () {
            var select = sel as HTMLSelectElement;
            var propId = select.getAttribute('data-prop-id')!;
            var cb = document.querySelector('.match-card__checkbox[data-prop-id="' + propId + '"]') as HTMLInputElement;
            if (select.value) {
                selectedBindings.set(propId, {
                    nodeId: select.getAttribute('data-node-id')!, field: select.getAttribute('data-field')!,
                    variableId: select.value, category: select.getAttribute('data-category')! as PropertyCategory,
                });
                if (cb) cb.checked = true;
            } else {
                selectedBindings.delete(propId);
                if (cb) cb.checked = false;
            }
            updateMatchCount();
            updateApplyButton();
        });
    });

    document.querySelectorAll('.match-card__instant-apply:not(.match-card__instant-apply--done)').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var button = btn as HTMLElement;
            var propId = button.getAttribute('data-prop-id')!;
            // Use dropdown-selected variable, falling back to data attribute
            var varId = button.getAttribute('data-var-id')!;
            var select = document.querySelector('.match-card__alt-select[data-prop-id="' + propId + '"]') as HTMLSelectElement;
            if (select && select.value) varId = select.value;
            var binding: BindingRequest = {
                nodeId: button.getAttribute('data-node-id')!,
                propertyId: propId,
                field: button.getAttribute('data-field')!,
                variableId: varId,
                category: button.getAttribute('data-category')! as PropertyCategory,
            };
            sendMessage({ type: 'apply-single-binding', payload: { binding: binding } });
        });
    });
}

function handleSingleBindingResult(propId: string, success: boolean, error?: string): void {
    if (success) {
        appliedProps.add(propId);
        selectedBindings.delete(propId);
        var card = document.querySelector('.match-card[data-prop-id="' + propId + '"]');
        if (card) {
            card.classList.add('match-card--applied');
            var btn = card.querySelector('.match-card__instant-apply');
            if (btn) {
                btn.classList.add('match-card__instant-apply--done');
                btn.textContent = t('match.applied');
            }
            var cb = card.querySelector('.match-card__checkbox') as HTMLInputElement;
            if (cb) { cb.checked = false; cb.disabled = true; }
            var sel = card.querySelector('.match-card__alt-select') as HTMLSelectElement;
            if (sel) sel.disabled = true;
        }
        showToast('success', t('toast.single_applied'));
        updateMatchCount();
        updateApplyButton();
    } else {
        showToast('error', t('toast.single_failed') + (error ? ': ' + error : ''));
    }
}

function findNodeByPropId(propId: string): { node: NodeMatchResult; match: PropertyMatch } | null {
    for (var i = 0; i < matchResults.length; i++) {
        for (var j = 0; j < matchResults[i].matches.length; j++) {
            if (matchResults[i].matches[j].property.id === propId) return { node: matchResults[i], match: matchResults[i].matches[j] };
        }
    }
    return null;
}

function updateMatchCount(): void {
    $('match-count').textContent = t('match.count', { selected: selectedBindings.size, total: countTotalMatches() });
}

function updateApplyButton(): void {
    var btn = $('btn-apply-all') as HTMLButtonElement;
    var count = selectedBindings.size;
    btn.disabled = count === 0;
    btn.textContent = count > 0 ? t('btn.apply.count', { count: count }) : t('btn.apply');
}

function countTotalMatches(): number {
    var total = 0;
    for (var i = 0; i < matchResults.length; i++) {
        for (var j = 0; j < matchResults[i].matches.length; j++) {
            if (shouldShowMatch(matchResults[i].matches[j])) total++;
        }
    }
    return total;
}

// ============================================================
// COLLECTIONS TREE (inherited checkboxes + collapsible)
// ============================================================

function renderCollectionsTree(collections: CollectionInfo[]): void {
    var container = $('collections-tree');
    if (collections.length === 0) {
        container.innerHTML = '<div class="text-xs text-tertiary" style="padding:8px">' + t('toast.no_vars_project') + '</div>';
        return;
    }

    // Separate by type (all are "variables" in Figma, but we can group visually)
    var html = '<div class="tree-divider__label">Variables</div>';
    for (var i = 0; i < collections.length; i++) html += renderCollectionNode(collections[i]);
    html += '<div class="tree-divider"></div>';
    html += '<div class="tree-divider__label">Styles</div>';
    html += '<div class="text-xs text-tertiary" style="padding:4px 0">— via variables only —</div>';
    container.innerHTML = html;
    wireTreeEvents(container);
}

function renderCollectionNode(col: CollectionInfo): string {
    var checked = settings.enabledCollections.length === 0 || settings.enabledCollections.indexOf(col.id) >= 0 ? 'checked' : '';
    var hasChildren = col.groups.length > 0;
    var html = '<div class="tree-node">';
    html += '<div class="tree-node__label">';
    if (hasChildren) html += '<button class="tree-node__toggle tree-node__toggle--expanded" data-toggle="true">▶</button>';
    else html += '<span style="width:16px;display:inline-block"></span>';
    html += '<input type="checkbox" class="tree-node__checkbox" data-collection-id="' + col.id + '" ' + checked + '>';
    html += '<span class="tree-node__icon">📚</span>';
    html += '<span class="tree-node__name">' + escapeHtml(col.name) + '</span>';
    html += '<span class="tree-node__count">' + col.variableCount + '</span>';
    html += '</div>';
    if (hasChildren) {
        html += '<div class="tree-node__children">';
        for (var i = 0; i < col.groups.length; i++) html += renderGroupNode(col.groups[i]);
        html += '</div>';
    }
    html += '</div>';
    return html;
}

function renderGroupNode(group: GroupInfo): string {
    var disabled = settings.disabledGroups.indexOf(group.path) >= 0;
    var checked = disabled ? '' : 'checked';
    var hasChildren = group.children.length > 0;
    var indent = (group.depth + 1) * 12;
    var html = '<div class="tree-node">';
    html += '<div class="tree-node__label" style="padding-left:' + indent + 'px">';
    if (hasChildren) html += '<button class="tree-node__toggle tree-node__toggle--expanded" data-toggle="true">▶</button>';
    else html += '<span style="width:16px;display:inline-block"></span>';
    html += '<input type="checkbox" class="tree-node__checkbox" data-group-path="' + escapeHtml(group.path) + '" ' + checked + '>';
    html += '<span class="tree-node__icon">📁</span>';
    html += '<span class="tree-node__name">' + escapeHtml(group.name) + '</span>';
    html += '<span class="tree-node__count">' + group.variableCount + '</span>';
    html += '</div>';
    if (hasChildren) {
        html += '<div class="tree-node__children">';
        for (var i = 0; i < group.children.length; i++) html += renderGroupNode(group.children[i]);
        html += '</div>';
    }
    html += '</div>';
    return html;
}

function wireTreeEvents(container: HTMLElement): void {
    container.querySelectorAll('.tree-node__toggle').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var toggle = btn as HTMLElement;
            var treeNode = toggle.closest('.tree-node');
            if (!treeNode) return;
            var children = treeNode.querySelector('.tree-node__children');
            if (!children) return;
            var isExpanded = toggle.classList.contains('tree-node__toggle--expanded');
            if (isExpanded) {
                toggle.classList.remove('tree-node__toggle--expanded');
                children.classList.add('tree-node__children--collapsed');
            } else {
                toggle.classList.add('tree-node__toggle--expanded');
                children.classList.remove('tree-node__children--collapsed');
            }
        });
    });

    container.querySelectorAll('.tree-node__checkbox').forEach(function (cb) {
        cb.addEventListener('change', function () {
            var input = cb as HTMLInputElement;
            var treeNode = input.closest('.tree-node');
            if (!treeNode) return;
            var childCbs = treeNode.querySelectorAll('.tree-node__children .tree-node__checkbox');
            childCbs.forEach(function (child) {
                (child as HTMLInputElement).checked = input.checked;
            });
            saveSettings();
        });
    });
}

// ============================================================
// PROFILES
// ============================================================

function setupProfileSearch(): void {
    $input('profile-search').addEventListener('input', function () {
        renderProfilesList();
    });
}

function renderProfilesList(): void {
    var container = $('profiles-list');
    var search = $input('profile-search').value.toLowerCase().trim();

    var filtered = profiles;
    if (search) {
        filtered = profiles.filter(function (p) { return p.name.toLowerCase().indexOf(search) >= 0; });
    }

    if (filtered.length === 0) {
        container.innerHTML = '<div class="profiles-empty">' + t('settings.profiles.empty') + '</div>';
        return;
    }

    var html = '<div class="profile-list">';
    for (var i = 0; i < filtered.length; i++) {
        var p = filtered[i];
        var dateStr = new Date(p.createdAt).toLocaleDateString();
        html += '<div class="profile-card" data-profile-name="' + escapeHtml(p.name) + '">';
        html += '<div class="profile-card__info">';
        html += '<div class="profile-card__name">' + escapeHtml(p.name) + '</div>';
        html += '<div class="profile-card__date">' + dateStr + '</div>';
        html += '</div>';
        html += '<button class="profile-card__delete" data-delete-profile="' + escapeHtml(p.name) + '" title="Delete">✕</button>';
        html += '</div>';
    }
    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('.profile-card').forEach(function (card) {
        card.addEventListener('click', function (e) {
            if ((e.target as HTMLElement).closest('.profile-card__delete')) return;
            var name = (card as HTMLElement).getAttribute('data-profile-name');
            if (name) sendMessage({ type: 'load-profile', payload: { name: name } });
        });
    });

    container.querySelectorAll('.profile-card__delete').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var name = (btn as HTMLElement).getAttribute('data-delete-profile')!;
            showModal(
                t('modal.delete'),
                t('modal.delete_profile', { name: name }),
                [
                    { label: t('modal.cancel'), type: 'ghost', action: closeModal },
                    { label: t('modal.delete'), type: 'danger', action: function () { sendMessage({ type: 'delete-profile', payload: { name: name } }); closeModal(); } },
                ]
            );
        });
    });
}

// ============================================================
// TOOLBAR
// ============================================================

function setupToolbar(): void {
    $('btn-save-profile').addEventListener('click', function () {
        showSaveProfileModal();
    });

    $('btn-export-settings').addEventListener('click', function () {
        sendMessage({ type: 'export-settings' });
    });

    $('btn-import-settings').addEventListener('click', function () {
        $input('file-import-settings').click();
    });
    $input('file-import-settings').addEventListener('change', function () {
        var fileInput = $input('file-import-settings');
        var files = fileInput.files;
        if (!files || files.length === 0) return;
        var reader = new FileReader();
        reader.onload = function () {
            try {
                var data = JSON.parse(reader.result as string) as ExportData;
                if (data.profiles && data.profiles.length > 0) {
                    var conflicting: string[] = [];
                    for (var i = 0; i < data.profiles.length; i++) {
                        for (var j = 0; j < profiles.length; j++) {
                            if (data.profiles[i].name === profiles[j].name) { conflicting.push(data.profiles[i].name); break; }
                        }
                    }
                    if (conflicting.length > 0) {
                        showModal(t('toolbar.import_settings'), t('modal.import_conflict') + '\n\n' + conflicting.join(', '),
                            [
                                { label: t('modal.cancel'), type: 'ghost', action: closeModal },
                                { label: t('modal.confirm'), type: 'primary', action: function () { sendMessage({ type: 'import-settings', payload: { data: data } }); closeModal(); } },
                            ]
                        );
                        return;
                    }
                }
                sendMessage({ type: 'import-settings', payload: { data: data } });
            } catch (e) { showToast('error', 'Invalid JSON file'); }
        };
        reader.readAsText(files[0]);
        fileInput.value = '';
    });

    $('btn-export-profiles').addEventListener('click', function () {
        sendMessage({ type: 'export-profiles' });
    });

    $('btn-import-profiles').addEventListener('click', function () {
        $input('file-import-profiles').click();
    });
    $input('file-import-profiles').addEventListener('change', function () {
        var fileInput = $input('file-import-profiles');
        var files = fileInput.files;
        if (!files || files.length === 0) return;
        var reader = new FileReader();
        reader.onload = function () {
            try {
                var imported = JSON.parse(reader.result as string) as SettingsProfile[];
                if (!Array.isArray(imported)) throw new Error('Not an array');
                var conflicting: string[] = [];
                for (var i = 0; i < imported.length; i++) {
                    for (var j = 0; j < profiles.length; j++) {
                        if (imported[i].name === profiles[j].name) { conflicting.push(imported[i].name); break; }
                    }
                }
                if (conflicting.length > 0) {
                    showModal(t('toolbar.import_profiles'), t('modal.import_conflict') + '\n\n' + conflicting.join(', '),
                        [
                            { label: t('modal.cancel'), type: 'ghost', action: closeModal },
                            { label: t('modal.confirm'), type: 'primary', action: function () { sendMessage({ type: 'import-profiles', payload: { profiles: imported } }); closeModal(); } },
                        ]
                    );
                } else {
                    sendMessage({ type: 'import-profiles', payload: { profiles: imported } });
                }
            } catch (e) { showToast('error', 'Invalid JSON file'); }
        };
        reader.readAsText(files[0]);
        fileInput.value = '';
    });

    $('btn-clear-settings').addEventListener('click', function () {
        showModal(t('toolbar.clear_settings'), t('modal.clear_settings'),
            [
                { label: t('modal.cancel'), type: 'ghost', action: closeModal },
                { label: t('modal.confirm'), type: 'danger', action: function () { sendMessage({ type: 'clear-settings' }); closeModal(); } },
            ]
        );
    });

    $('btn-clear-profiles').addEventListener('click', function () {
        showModal(t('toolbar.clear_profiles'), t('modal.clear_profiles'),
            [
                { label: t('modal.cancel'), type: 'ghost', action: closeModal },
                { label: t('modal.confirm'), type: 'danger', action: function () { sendMessage({ type: 'clear-profiles' }); closeModal(); } },
            ]
        );
    });
}

function showSaveProfileModal(): void {
    var bodyHtml = '<label style="font-size:12px;font-weight:500">' + t('modal.save_profile.label') + '</label>';
    bodyHtml += '<input type="text" id="modal-profile-name" placeholder="' + t('modal.save_profile.placeholder') + '" autofocus>';
    bodyHtml += '<div class="modal-warning hidden" id="modal-overwrite-warning"></div>';

    showModal(t('modal.save_profile.title'), bodyHtml,
        [
            { label: t('modal.cancel'), type: 'ghost', action: closeModal },
            {
                label: t('modal.save'), type: 'primary', action: function () {
                    var nameInput = document.getElementById('modal-profile-name') as HTMLInputElement;
                    var name = nameInput.value.trim();
                    if (!name) return;
                    var exists = false;
                    for (var i = 0; i < profiles.length; i++) {
                        if (profiles[i].name === name) { exists = true; break; }
                    }
                    if (exists) {
                        var warning = document.getElementById('modal-overwrite-warning');
                        if (warning && warning.classList.contains('hidden')) {
                            warning.classList.remove('hidden');
                            warning.textContent = t('modal.save_profile.overwrite', { name: name });
                            return;
                        }
                    }
                    sendMessage({ type: 'save-profile', payload: { name: name, settings: settings } });
                    closeModal();
                }
            },
        ], true
    );

    setTimeout(function () {
        var input = document.getElementById('modal-profile-name') as HTMLInputElement;
        if (input) input.focus();
    }, 100);
}

function showRegexHintModal(): void {
    var html = '<div class="text-sm" style="line-height:1.5; color:var(--color-text-secondary)">' +
        '<p>' + t('modal.regex.desc') + '</p>' +
        '<ul style="margin:12px 0 0; padding-left:24px;">' +
        '<li style="margin-bottom:8px"><code>btn, icon</code> — ' + t('modal.regex.ex1') + '</li>' +
        '<li style="margin-bottom:8px"><code>/^Button/</code> — ' + t('modal.regex.ex2') + '</li>' +
        '<li><code>/([Bb]tn|Icon)/</code> — ' + t('modal.regex.ex3') + '</li>' +
        '</ul>' +
        '</div>';

    showModal(t('modal.regex.title'), html, [
        { label: t('modal.close'), type: 'primary', action: closeModal }
    ], true);
}

// ============================================================
// MODAL SYSTEM
// ============================================================

interface ModalButton {
    label: string;
    type: 'primary' | 'ghost' | 'danger';
    action: () => void;
}

function showModal(title: string, content: string, buttons: ModalButton[], isHtml?: boolean): void {
    $('modal-title').textContent = title;
    if (isHtml) {
        $('modal-body').innerHTML = content;
    } else {
        $('modal-body').textContent = content;
    }

    var actionsHtml = '';
    for (var i = 0; i < buttons.length; i++) {
        var btnClass = 'btn btn--sm';
        if (buttons[i].type === 'primary') btnClass += ' btn--primary';
        else if (buttons[i].type === 'danger') btnClass += ' btn--danger';
        else btnClass += ' btn--ghost';
        actionsHtml += '<button class="' + btnClass + '" data-modal-btn="' + i + '">' + buttons[i].label + '</button>';
    }
    $('modal-actions').innerHTML = actionsHtml;

    $('modal-actions').querySelectorAll('[data-modal-btn]').forEach(function (btn) {
        var idx = parseInt((btn as HTMLElement).getAttribute('data-modal-btn')!);
        btn.addEventListener('click', function () { buttons[idx].action(); });
    });

    $('modal-overlay').classList.remove('hidden');
    $('modal-overlay').onclick = function (e) {
        if (e.target === $('modal-overlay')) closeModal();
    };
}

function closeModal(): void {
    $('modal-overlay').classList.add('hidden');
}

// ============================================================
// REPORT
// ============================================================

function renderReport(summary: BindingSummary): void {
    $('report-empty').classList.add('hidden');
    $('report-results').classList.remove('hidden');
    var html = '<div class="report-grid">';
    html += renderReportStat(String(summary.total), t('report.total'), '');
    html += renderReportStat(String(summary.applied), t('report.applied'), 'text-success');
    html += renderReportStat(String(summary.skipped), t('report.skipped'), 'text-tertiary');
    html += renderReportStat(String(summary.errors), t('report.errors'), summary.errors > 0 ? 'text-error' : 'text-tertiary');
    html += '</div>';
    $('report-results').innerHTML = html;
    $('tab-count-report').textContent = String(summary.applied);
}

function renderReportStat(value: string, label: string, colorClass: string): string {
    return '<div class="report-stat"><span class="report-stat__value ' + colorClass + '">' + value + '</span><span class="report-stat__label">' + label + '</span></div>';
}

// ============================================================
// TOAST
// ============================================================

function showToast(type: string, message: string): void {
    var container = $('toast-container');
    var toast = document.createElement('div');
    toast.className = 'toast toast--' + type;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function () {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = '200ms ease';
        setTimeout(function () { toast.remove(); }, 200);
    }, 3000);
}

// ============================================================
// FILE DOWNLOAD
// ============================================================

function triggerDownload(content: string, filename: string): void {
    try {
        var blob = new Blob([content], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    } catch (e) {
        showModal(filename, '<textarea readonly>' + escapeHtml(content) + '</textarea>',
            [{ label: 'OK', type: 'primary', action: closeModal }], true);
    }
}

// ============================================================
// HELPERS
// ============================================================

function getNodeTypeIcon(type: string): string {
    var icons: Record<string, string> = {
        'FRAME': '▢', 'GROUP': '◫', 'RECTANGLE': '■', 'ELLIPSE': '●',
        'TEXT': 'T', 'VECTOR': '✦', 'COMPONENT': '◇', 'INSTANCE': '◆',
        'LINE': '─', 'STAR': '★', 'POLYGON': '⬡', 'BOOLEAN_OPERATION': '⊕',
    };
    return icons[type] || '▢';
}

function getCategoryIcon(cat: PropertyCategory): string {
    var icons: Record<string, string> = {
        'color': '🎨', 'spacing': '↔', 'size': '📐', 'radius': '◐',
        'opacity': '◑', 'stroke': '✏', 'effect': '✨', 'typography': '🔤',
    };
    return icons[cat] || '•';
}

function getConfidenceClass(conf: number): string {
    if (conf >= 90) return 'confidence--high';
    if (conf >= 70) return 'confidence--medium';
    return 'confidence--low';
}

function escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function sendMessage(msg: any): void {
    parent.postMessage({ pluginMessage: msg }, '*');
}
