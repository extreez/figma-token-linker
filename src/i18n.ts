// ============================================================
// Token Linker v2.0 — Internationalization (i18n)
// Supports: Russian (ru), English (en)
// ============================================================

export type Locale = 'ru' | 'en';

export interface Translations {
    [key: string]: string;
}

const ru: Translations = {
    // Header
    'header.title': 'Token Linker',

    // Tabs
    'tab.preview': 'Привязки',
    'tab.settings': 'Настройки',
    'tab.report': 'Отчёт',

    // Selection bar
    'selection.none': 'Ничего не выделено',
    'selection.count': 'Выделено: {count}',
    'selection.element_one': 'элемент',
    'selection.element_few': 'элемента',
    'selection.element_many': 'элементов',

    // Buttons
    'btn.scan': '🔍 Сканировать',
    'btn.scan.empty': '🔍 Сканировать выделение',
    'btn.scanning': '⏳ Сканирую...',
    'btn.apply': 'Применить выбранные',
    'btn.apply.count': 'Применить выбранные ({count})',
    'btn.reload': 'Обновить',

    // Empty states
    'empty.preview.title': 'Нет результатов',
    'empty.preview.desc': 'Выделите элементы и нажмите «Сканировать» для поиска подходящих токенов',
    'empty.report.title': 'Нет отчётов',
    'empty.report.desc': 'Примените привязки, чтобы увидеть результат',

    // Match results
    'match.count': '{selected}/{total} выбрано',
    'match.exact': 'Точное совпадение',
    'match.current': 'Текущее',
    'match.token': 'Токен',
    'match.no_bind': '— Не привязывать —',
    'match.bound': 'Привязана',

    // Preview filter
    'filter.hide_exact': 'Скрыть точные совпадения',
    'filter.hide_above': 'Скрыть выше',

    // Settings sections
    'settings.language': 'Язык',
    'settings.language.ru': 'Русский',
    'settings.language.en': 'English',

    'settings.categories': 'Категории свойств',
    'settings.categories.desc': 'Какие свойства сканировать',
    'cat.color': 'Цвета (заливки, обводки)',
    'cat.spacing': 'Отступы (padding, gap)',
    'cat.size': 'Размеры (ширина, высота)',
    'cat.radius': 'Скругления',
    'cat.opacity': 'Прозрачность',
    'cat.stroke': 'Обводка (толщина)',
    'cat.effect': 'Эффекты (тени, blur)',
    'cat.typography': 'Типографика',

    'settings.thresholds': 'Пороги совпадения',
    'settings.min_confidence': 'Мин. уверенность для авто-выбора',
    'settings.max_delta_e': 'Макс. Delta E (цвета)',
    'settings.max_num_diff': 'Макс. разница чисел',

    'settings.behavior': 'Поведение',
    'settings.only_unbound': 'Только неприязанные свойства',
    'settings.use_scopes': 'Учитывать Scopes переменных',
    'settings.overwrite': 'Перезаписывать существующие',
    'settings.ignore_components': 'Игнорировать компоненты (master)',
    'settings.ignore_instances': 'Игнорировать инстансы',

    'settings.node_filter': 'Фильтр нод по имени',
    'settings.node_filter.include': 'Включить (содержит)',
    'settings.node_filter.exclude': 'Исключить (содержит)',
    'settings.node_filter.include.hint': 'напр. button, card',
    'settings.node_filter.exclude.hint': 'напр. icons, divider',

    'settings.path_filter': 'Фильтр нод по пути',
    'settings.path_filter.include': 'Путь содержит',
    'settings.path_filter.exclude': 'Путь не содержит',
    'settings.path_filter.include.hint': 'напр. Header, Sidebar',
    'settings.path_filter.exclude.hint': 'напр. _hidden, old',

    'settings.var_filter': 'Фильтр переменных',
    'settings.var_filter.include': 'Включить (содержит)',
    'settings.var_filter.exclude': 'Исключить (содержит)',
    'settings.var_filter.include.hint': 'напр. brand, semantic',
    'settings.var_filter.exclude.hint': 'напр. deprecated, old',

    'settings.collections': 'Коллекции и группы',
    'settings.collections.select_all': 'Выбрать все',

    // Preferences (v6.0)
    'settings.preferences': 'Предпочтения',
    'settings.zoom_to_node': 'Зуммировать к ноде при фокусе',
    'settings.persist_approved': 'Запоминать статус «Одобрено»',
    'settings.color_format': 'Цветовой формат',

    // Opacity
    'settings.force_opacity': 'Особое правило прозрачности',
    'settings.force_opacity.desc': 'Докручивать прозрачность до ближайшего токена в зоне у 1.0',
    'settings.opacity_range': 'Диапазон поиска',

    // Section reset
    'section.reset': 'Сбросить',

    // Profiles
    'settings.profiles': 'Профили',
    'settings.profiles.search': 'Поиск профилей...',
    'settings.profiles.empty': 'Нет сохранённых профилей',
    'settings.profiles.created': 'Создан',

    // Toolbar
    'toolbar.save_profile': 'Сохранить профиль',
    'toolbar.import_settings': 'Импорт настроек',
    'toolbar.export_settings': 'Экспорт настроек',
    'toolbar.import_profiles': 'Импорт профилей',
    'toolbar.export_profiles': 'Экспорт профилей',
    'toolbar.clear_settings': 'Сбросить настройки',
    'toolbar.clear_profiles': 'Очистить профили',

    // Modals
    'modal.save_profile.title': 'Сохранить профиль',
    'modal.save_profile.label': 'Название профиля',
    'modal.save_profile.placeholder': 'Мой профиль',
    'modal.save_profile.overwrite': 'Профиль «{name}» уже существует. Перезаписать?',
    'modal.confirm': 'Подтвердить',
    'modal.cancel': 'Отмена',
    'modal.save': 'Сохранить',
    'modal.delete': 'Удалить',
    'modal.delete_profile': 'Удалить профиль «{name}»?',
    'modal.delete_all_profiles': 'Удалить все профили? Это необратимо.',
    'modal.clear_settings': 'Сбросить все настройки к значениям по умолчанию?',
    'modal.clear_profiles': 'Удалить все профили? Это необратимо.',
    'modal.import_conflict': 'Профили с совпадающими именами будут перезаписаны. Если вы хотите сохранить старые, измените имена в JSON файле.',

    // Regex Help
    'modal.regex.title': 'Использование регулярных выражений',
    'modal.regex.desc': 'Вы можете использовать запятые для обычного поиска или вводить полноценные регулярные выражения (Ruby-подобный синтаксис):',
    'modal.regex.ex1': 'Обычное совпадение со словом "btn" ИЛИ "icon"',
    'modal.regex.ex2': 'Regex: начинается со слова "Button" (с учетом регистра)',
    'modal.regex.ex3': 'Regex: совпадает с "Btn", "btn", "Icon"',
    'modal.close': 'Закрыть',

    // Instant apply
    'match.apply_now': 'Применить',
    'match.applied': '✅ Применено',

    // Preview (v6.0)
    'filter.categories': 'Фильтр по категориям',
    'filter.categories_btn': 'Свойства',
    'group.approved': 'Одобрено',
    'group.approve': 'Одобрить',
    'preview.collapse_all': 'Свернуть всё',
    'tree.collapse_all': 'Свернуть всё',
    'settings.collapse_all': 'Свернуть всё',

    // Report
    'report.title': 'Результат привязки',
    'report.total': 'Всего',
    'report.applied': 'Применено',
    'report.skipped': 'Пропущено',
    'report.errors': 'Ошибок',
    'report.success': 'успех',

    // Toasts
    'toast.no_selection': 'Ничего не выделено. Выделите элементы на холсте.',
    'toast.no_vars': 'Нет доступных переменных для подбора',
    'toast.no_props': 'Привязываемые свойства не найдены',
    'toast.vars_loaded': 'Загружено {count} переменных из {cols} коллекций',
    'toast.no_vars_project': 'Переменные не найдены в проекте',
    'toast.matches_found': 'Найдено {count} совпадений',
    'toast.no_matches': 'Совпадений не найдено. Проверьте настройки',
    'toast.applied': 'Применено: {applied} | Ошибок: {errors}',
    'toast.no_bindings': 'Нет привязок для применения',
    'toast.profile_saved': 'Профиль «{name}» сохранён',
    'toast.profile_loaded': 'Профиль «{name}» загружен',
    'toast.profile_deleted': 'Профиль «{name}» удалён',
    'toast.profiles_cleared': 'Все профили удалены',
    'toast.settings_cleared': 'Настройки сброшены',
    'toast.imported': 'Настройки импортированы',
    'toast.single_applied': 'Токен привязан',
    'toast.single_failed': 'Ошибка привязки',

    // v7.0 Review mode
    'header.display': 'Элементы шапки',
    'header.progress_bar': 'Прогресс бар',
    'header.approve_btn': 'Кнопка одобрить',
    'header.apply_all_btn': 'Применить всё',
    'header.apply_sel_btn': 'Применить выбранное',
    'header.counter': 'Счётчик',
    'header.review_mode': 'Ревью мод',
    'group.apply_all': 'Применить всё',
    'group.apply_selected': 'Применить выбранное',
    'group.apply_all_short': '🔗 всё',
    'group.apply_sel_short': '🔗 выбранное',
    'settings.apply_btn_style': 'Стиль кнопок применения',
    'settings.apply_btn_style.full': 'Полный текст',
    'settings.apply_btn_style.short': 'Короткий текст',
    'settings.apply_btn_style.icons': 'Иконки',
    'settings.apply_btn_style.dropdown': 'Дропдаун',
    'settings.apply_mode': 'Режим применения',
    'settings.apply_mode.selected': 'Применить выбранное',
    'settings.apply_mode.approved': 'Применить одобренное',
    'btn.apply.approved': 'Применить одобренное',
    'btn.apply.approved.count': 'Применить одобренное ({count})',
};

const en: Translations = {
    // Header
    'header.title': 'Token Linker',

    // Tabs
    'tab.preview': 'Bindings',
    'tab.settings': 'Settings',
    'tab.report': 'Report',

    // Selection bar
    'selection.none': 'Nothing selected',
    'selection.count': 'Selected: {count}',
    'selection.element_one': 'element',
    'selection.element_few': 'elements',
    'selection.element_many': 'elements',

    // Buttons
    'btn.scan': '🔍 Scan',
    'btn.scan.empty': '🔍 Scan selection',
    'btn.scanning': '⏳ Scanning...',
    'btn.apply': 'Apply selected',
    'btn.apply.count': 'Apply selected ({count})',
    'btn.reload': 'Reload',

    // Empty states
    'empty.preview.title': 'No results',
    'empty.preview.desc': 'Select elements and click "Scan" to find matching tokens',
    'empty.report.title': 'No reports',
    'empty.report.desc': 'Apply bindings to see results',

    // Match results
    'match.count': '{selected}/{total} selected',
    'match.exact': 'Exact match',
    'match.current': 'Current',
    'match.token': 'Token',
    'match.no_bind': '— Skip —',
    'match.bound': 'Bound',

    // Preview filter
    'filter.hide_exact': 'Hide exact matches',
    'filter.hide_above': 'Hide above',

    // Settings sections
    'settings.language': 'Language',
    'settings.language.ru': 'Русский',
    'settings.language.en': 'English',

    'settings.categories': 'Property categories',
    'settings.categories.desc': 'Which properties to scan',
    'cat.color': 'Colors (fills, strokes)',
    'cat.spacing': 'Spacing (padding, gap)',
    'cat.size': 'Size (width, height)',
    'cat.radius': 'Border radius',
    'cat.opacity': 'Opacity',
    'cat.stroke': 'Stroke (weight)',
    'cat.effect': 'Effects (shadows, blur)',
    'cat.typography': 'Typography',

    'settings.thresholds': 'Match thresholds',
    'settings.min_confidence': 'Min confidence for auto-select',
    'settings.max_delta_e': 'Max Delta E (colors)',
    'settings.max_num_diff': 'Max number difference',

    'settings.behavior': 'Behavior',
    'settings.only_unbound': 'Only unbound properties',
    'settings.use_scopes': 'Respect token scopes',
    'settings.overwrite': 'Overwrite existing bindings',
    'settings.ignore_components': 'Ignore components (master)',
    'settings.ignore_instances': 'Ignore instances',

    'settings.node_filter': 'Node name filter',
    'settings.node_filter.include': 'Include (contains)',
    'settings.node_filter.exclude': 'Exclude (contains)',
    'settings.node_filter.include.hint': 'e.g. button, card',
    'settings.node_filter.exclude.hint': 'e.g. icons, divider',

    'settings.path_filter': 'Node path filter',
    'settings.path_filter.include': 'Path contains',
    'settings.path_filter.exclude': 'Path excludes',
    'settings.path_filter.include.hint': 'e.g. Header, Sidebar',
    'settings.path_filter.exclude.hint': 'e.g. _hidden, old',

    'settings.var_filter': 'Variable filter',
    'settings.var_filter.include': 'Include (contains)',
    'settings.var_filter.exclude': 'Exclude (contains)',
    'settings.var_filter.include.hint': 'e.g. brand, semantic',
    'settings.var_filter.exclude.hint': 'e.g. deprecated, old',

    'settings.collections': 'Collections & groups',
    'settings.collections.select_all': 'Select all',

    // Preferences (v6.0)
    'settings.preferences': 'Preferences',
    'settings.zoom_to_node': 'Zoom to node on focus',
    'settings.persist_approved': 'Remember approved state',
    'settings.color_format': 'Color format display',

    // Opacity
    'settings.force_opacity': 'Opacity near-1.0 rule',
    'settings.force_opacity.desc': 'Match near-1.0 opacity to nearest opacity token',
    'settings.opacity_range': 'Search range',

    // Section reset
    'section.reset': 'Reset',

    // Profiles
    'settings.profiles': 'Profiles',
    'settings.profiles.search': 'Search profiles...',
    'settings.profiles.empty': 'No saved profiles',
    'settings.profiles.created': 'Created',

    // Toolbar
    'toolbar.save_profile': 'Save profile',
    'toolbar.import_settings': 'Import settings',
    'toolbar.export_settings': 'Export settings',
    'toolbar.import_profiles': 'Import profiles',
    'toolbar.export_profiles': 'Export profiles',
    'toolbar.clear_settings': 'Clear settings',
    'toolbar.clear_profiles': 'Clear profiles',

    // Modals
    'modal.save_profile.title': 'Save profile',
    'modal.save_profile.label': 'Profile name',
    'modal.save_profile.placeholder': 'My profile',
    'modal.save_profile.overwrite': 'Profile "{name}" already exists. Overwrite?',
    'modal.confirm': 'Confirm',
    'modal.cancel': 'Cancel',
    'modal.save': 'Save',
    'modal.delete': 'Delete',
    'modal.delete_profile': 'Delete profile "{name}"?',
    'modal.delete_all_profiles': 'Delete all profiles? This cannot be undone.',
    'modal.clear_settings': 'Reset all settings to defaults?',
    'modal.clear_profiles': 'Delete all profiles? This action cannot be undone.',
    'modal.import_conflict': 'Profiles with matching names will be overwritten. Change names in JSON before importing to keep both.',

    // Regex Help
    'modal.regex.title': 'Using Regular Expressions',
    'modal.regex.desc': 'You can use commas for basic text search or enter full regular expressions for advanced targeting:',
    'modal.regex.ex1': 'Basic match for text containing "btn" OR "icon"',
    'modal.regex.ex2': 'Regex: string exactly starts with "Button"',
    'modal.regex.ex3': 'Regex: matches "Btn", "btn", or "Icon"',
    'modal.close': 'Close',

    // Instant apply
    'match.apply_now': 'Apply',
    'match.applied': '\u2705 Applied',

    // Preview (v6.0)
    'filter.categories': 'Filter by category',
    'filter.categories_btn': 'Properties',
    'group.approved': 'Approved',
    'group.approve': 'Approve',
    'preview.collapse_all': 'Collapse all',
    'tree.collapse_all': 'Collapse all',
    'settings.collapse_all': 'Collapse all',

    // Report
    'report.title': 'Binding results',
    'report.total': 'Total',
    'report.applied': 'Applied',
    'report.skipped': 'Skipped',
    'report.errors': 'Errors',
    'report.success': 'success',

    // Toasts
    'toast.no_selection': 'Nothing selected. Select elements on the canvas.',
    'toast.no_vars': 'No variables available for matching',
    'toast.no_props': 'No bindable properties found',
    'toast.vars_loaded': 'Loaded {count} variables from {cols} collections',
    'toast.no_vars_project': 'No variables found in project',
    'toast.matches_found': 'Found {count} matches',
    'toast.no_matches': 'No matches found. Check settings',
    'toast.applied': 'Applied: {applied} | Errors: {errors}',
    'toast.no_bindings': 'No bindings to apply',
    'toast.profile_saved': 'Profile "{name}" saved',
    'toast.profile_loaded': 'Profile "{name}" loaded',
    'toast.profile_deleted': 'Profile "{name}" deleted',
    'toast.profiles_cleared': 'All profiles deleted',
    'toast.settings_cleared': 'Settings reset',
    'toast.imported': 'Settings imported',
    'toast.single_applied': 'Token bound',
    'toast.single_failed': 'Binding failed',

    // v7.0 Review mode
    'header.display': 'Header elements',
    'header.progress_bar': 'Progress bar',
    'header.approve_btn': 'Approve button',
    'header.apply_all_btn': 'Apply all',
    'header.apply_sel_btn': 'Apply selected',
    'header.counter': 'Counter',
    'header.review_mode': 'Review mode',
    'group.apply_all': 'Apply all',
    'group.apply_selected': 'Apply selected',
    'group.apply_all_short': '🔗 all',
    'group.apply_sel_short': '🔗 selected',
    'settings.apply_btn_style': 'Apply button style',
    'settings.apply_btn_style.full': 'Full text',
    'settings.apply_btn_style.short': 'Short text',
    'settings.apply_btn_style.icons': 'Icons',
    'settings.apply_btn_style.dropdown': 'Dropdown',
    'settings.apply_mode': 'Apply mode',
    'settings.apply_mode.selected': 'Apply selected',
    'settings.apply_mode.approved': 'Apply approved',
    'btn.apply.approved': 'Apply approved',
    'btn.apply.approved.count': 'Apply approved ({count})',
};

const locales: Record<Locale, Translations> = { ru, en };
let currentLocale: Locale = 'en';

/**
 * Set the active locale
 */
export function setLocale(locale: Locale): void {
    currentLocale = locale;
}

/**
 * Get the active locale
 */
export function getLocale(): Locale {
    return currentLocale;
}

/**
 * Translate a key with optional interpolation.
 * Usage: t('selection.count', { count: 5 }) → "Selected: 5"
 */
export function t(key: string, params?: Record<string, string | number>): string {
    let text = locales[currentLocale][key] || locales['en'][key] || key;
    if (params) {
        for (const [k, v] of Object.entries(params)) {
            text = text.replace(`{${k}}`, String(v));
        }
    }
    return text;
}

/**
 * Russian pluralization
 */
export function pluralizeRu(n: number, one: string, few: string, many: string): string {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 19) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
}
