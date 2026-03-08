<p align="center">
  <img src="logo.png" alt="Token Linker Plugin" width="128"/>
</p>
<h1 align="center">🔗 Figma Token Linker</h1>

<p align="center">
  <strong>The ultimate plugin for automatically detecting and applying Design Tokens (Variables) to raw values in your Figma files.</strong><br>
  <a href="#-russian-documentation">🇷🇺 Читать документацию на русском</a> | <a href="#-english-documentation">🇬🇧 English Documentation</a>
</p>

---

## 🇬🇧 English Documentation

### 📌 Overview
Token Linker is a powerful Figma plugin built to streamline and automate the process of linking local raw values (RGB colors, opacities, corner radii, spacing, and dimensions) directly to Figma **Variables (Design Tokens)**. Instead of meticulously clicking through each node in the component hierarchy, you can click one button and confidently watch Token Linker do the heavy lifting in seconds.

### ✨ Core Features & Possibilities

#### 1. 🎨 Smart Color Matching (CIEDE2000 Algorithm)
Unlike most plugins that simply compare `RGB` values mathematically (which fails to align with human eye perception), Token Linker incorporates the advanced **CIEDE2000 (Delta-E)** color difference algorithm.
- **What it does:** It intelligently finds visual matches even if Hex codes are slightly off (e.g., `#FFFFFF` vs `#FCFCFC`).
- **Feature Options:** You can strictly configure the maximum `Delta-E` (from exact match `0` to visually similar `10`) in the "Settings" tab.

#### 2. 🌁 Advanced Opacity & Alpha Handling (v4.0)
Figma stores semitransparent backgrounds as colors containing Alpha channels (RGBA).
- **The "Near-1.0" Rule:** If your shape has a normal color but a manual layer opacity (e.g., `0.97`), turning on **"Opacity near-1.0 rule"** allows the plugin to look for actual Color variables with alpha channels (`blue-alpha-80`) instead of just overriding your object with an opaque `blue-500` token.
- **Custom Search Radius:** Control how aggressively the plugin searches for appropriate alpha Tokens when layer opacity goes near 1.0 (defaults to `0.2` radius).

#### 3. 🔍 Granular Node Filtering with Regex
Large files include countless utility or system layers (`_hidden`, lines, layout backgrounds).
- **Nodes & Paths Mapping:** You can include or exclude nodes based on their **Name** or layer **Path** (e.g., `Card > Button > Text`).
- **Regular Expressions (Regex):** Easily search using full JavaScript regex patterns by wrapping the search in slashes. 
  - *Example 1:* `/btn/i` (case-insensitive keyword search).
  - *Example 2:* `/^(Button|Card)$/` (exactly matching the word Button or Card).
  - *Fallback:* You can still just write words separated by commas (`button, list, card`).

#### 4. 🗃️ Profiles Management & External JSON
You often handle different projects or different libraries in Figma. Instead of manually turning on filters and features for each environment, save everything!
- **Save Profiles:** In the Settings tab, press the 💾 diskette icon to save a config preset (e.g., "Web Mobile Profile").
- **Import / Export JSON:** Download a backup of all your config data and share the `.json` file with your teammates. They can import it in 1 click!

#### 5. 🎯 Scope Awareness (New in v5.0)
Figma variables have `scopes` (e.g., restricted to "Corner Radius" or "Text Fill").
- **Respect Token Scopes:** When enabled in the Settings tab, Token Linker intelligently checks if a variable's allowed scopes match the property being linked. This prevents mistakenly applying a Corner Radius token to a layer's Fill color.

#### 6. 🌗 Theme / Mode Selection per Collection (New in v5.0)
Figma variables often have multiple modes (e.g., Light and Dark themes). 
- **Accurate Scanning:** You can now select a specific `Mode` from a dropdown next to each collection in the UI. Token Linker will use the values from that chosen mode during its scanning process, ensuring accurate matching against your design's actual theme.

### 🚀 Step-By-Step Workflow Guide

1. **Select on Canvas:** Grab any frame(s), group, or components on your Figma canvas.
2. **Open Plugin:** Launch `Token Linker` and go to the **Settings** tab.
3. **Configure Targets:** Pick what you want to replace:
   - `Fills & Strokes`
   - `Opacity`
   - `Spacing & Padding`
   - `Size (Width/Height)`
   - `Corner Radius`
4. **Adjust Thresholds:** E.g., Size Difference `0px` if you want strict dimension mapping, or `2px` if handoff components are slightly broken.
5. **Scan Selection:** Open the **Bindings** tab and click the scanning button. Token Linker analyzes *hundreds* of children nodes instantly.
6. **Apply Binding:** Scroll through pending results. The top match is automatically selected. Hit **Apply All**. Success! 🎉

### 📚 FAQs (Frequently Asked Questions)
**Q: The plugin says "No variables found in project". What's wrong?**  
A: Ensure your design system variables (Local Variables) are defined and published, or at least exist within the current file memory space. Token Linker cannot fetch Variables residing in removed files or unlinked libraries.

**Q: Can I ignore instances and only bind the Master Component?**  
A: Absolutely! Turn on the **"Ignore instances"** checkbox in the main settings tab.

**Q: Where can I report issues or contribute?**  
A: Feel free to visit the GitHub repository wrapper: [extreez/figma-token-linker](https://github.com/extreez/figma-token-linker).

---

## 🇷🇺 Russian Documentation

### 📌 Обзор
Token Linker — это мощный плагин для Figma, созданный для автоматизации привязки "сырых" значений (цветов, отступов, скруглений, размеров и прозрачности) к вашим **Переменным (Дизайн Токенам)** в Figma. Вместо того, чтобы вручную перебирать и кликать каждый слой компонента или макета, один клик мыши заставит Token Linker сделать всю тяжелую работу за секунды.

### ✨ Ключевые функции и Главные возможности

#### 1. 🎨 Умный поиск цветов (CIEDE2000 Алгоритм)
В отличие от многих плагинов, которые сравнивают `RGB` лишь математически, Token Linker включает продвинутый алгоритм **CIEDE2000 (Delta-E)**.
- **В чем смысл:** Алгоритм способен учитывать особенности восприятия человеческого глаза. Даже если цвета немного отличаются по HEX (`#FFFFFF` против `#FCFCFC`), плагин найдет визуально правильный токен.
- **Гибкость:** Вы можете жестко настроить пороги совпадения Delta-E в настройках (0 — идеальное совпадение, 10 — похожее отклонение).

#### 2. 🌁 Продвинутая логика прозрачности (v4.0)
Figma хранит цвета с прозрачностью как массивы Color со слоем Alpha (RGBA). 
- **Правило "У единицы (near-1.0)":** Зачастую дизайнеры не делают токен с `Alpha: 1.0`, потому что это просто основной "глухой" цвет. Однако, если объект имеет цвет, но при этом его непрозрачность выставлена в `0.97` (частая ошибка или особенность макета), включённый тумблер заставит плагин искать специфичные токены из базы, такие как `blue-alpha-80` (у которых есть свой заниженный альфа-канал), вместо того, чтобы просто приклеить `blue-500` с плотностью `100%`.
- **Радиус отклонения:** Настраивайте `Слайдер радиуса`, чтобы искать токены, которые будут захватывать такие «поломанные» около-единичные прозрачности (по умолчанию радиус 0.2).

#### 3. 🔍 Детальная фильтрация свойств с поддержкой Regex
В массивных дизайн-системах многие слои не должны линковаться (вспомогательные баундбоксы, служебные фреймы).
- **Исключения и Добавления:** Ограничивайте поведение плагина фильтруя слои по их **имени**, по их иерархии в **пути** слоя (например: `Button > Frame > Text`), и даже по названиям самих **Стилей/Токенов**.
- **Регулярные выражения (Regex):** Плагин теперь поддерживает обычные JS-регулярки! Просто оберните слои в слэши:
  - *Пример 1:* `/btn/i` (ищет btn игнорируя регистр).
  - *Пример 2:* `/^(Button|Card)$/` (ищет строго целые слова Button или Card).
  - *Просто текст:* Если не хотите использовать регулярки, просто вводите слова через запятую (`card, header`).

#### 4. 🗃️ Менеджер Профилей и Внешний JSON
Работая на нескольких проектах одновременно вам требуются разные допуски и разные параметры фильтрации. Больше не нужно переключать рычаги вручную!
- **Сохранение Профиля:** Нажмите на иконку 💾 дискеты во вкладке Настройки, чтобы сохранить сетап под понятным именем.
- **Экспорт / Импорт:** Сохраните все конфигурации и список ваших профилей в локальный `.json` файл в один клик и перешлите коллегам или загрузите на другом устройстве.

#### 5. 🎯 Распознавание Scopes (New in v5.0)
Переменные (Variables) в Figma имеют параметр `scopes`, который ограничивает область их применения (например, только для скруглений или только для текста).
- **Учитывание Scopes:** При включении в настройках, Token Linker будет проверять, разрешено ли применять токен к данному свойству. Это исключает случайное применение токена "Скругление углов" к цвету заливки.

#### 6. 🌗 Выбор Mode (Темы) для каждой коллекции (New in v5.0)
Часто у одной коллекции токенов есть несколько режимов (`Modes`), например, Светлая и Темная темы.
- **Точное сканирование:** В списке коллекций теперь есть выпадающий список для выбора `Mode`. Это позволяет плагину сканировать значения именно в выбранной теме, что гарантирует точное совпадение при поиске соответствий на макете (ведь цвет может быть темным в макете, потому что это темная тема).

### 🚀 Пошаговое руководство

1. **Выделите на холсте:** Возьмите любой компонент, группу или набор фреймов в Figma.
2. **Откройте плагин:** Перейдите во вкладку **Settings** (Настройки).
3. **Настройте цели:** Включите, что конкретно вы хотите заменить переменными:
   - `Fills & Strokes` (Заливки/Обводки)
   - `Opacity` (Прозрачность)
   - `Spacing & Padding` (Отступы)
   - `Size (Width/Height)` (Размеры)
   - `Corner Radius` (Скругления)
4. **Установите допуски отклонений:** Нужно точное совпадение? Ставьте отступ `0px` и Delta-E `0`.
5. **Сканирование:** Вернитесь на вкладку **Bindings** и нажмите кнопку "Scan". Плагин обработает сотни нод и слоев за миллисекунды.
6. **Применение:** Просмотрите превью потенциальных привязок. Если на один цвет подходят 3 токена, плагин предложит выбрать из выпадающего списка. Нажмите **Apply All**. Готово! 🎉 

### 📚 ЧАВО (Часто задаваемые вопросы)
**В: Плагин выдает "Не найдены переменные в проекте". Почему?**  
О: Убедитесь, что дизайн-токены (Local Variables) созданы в этом файле, либо подключены как внешняя библиотека (Assets -> Libraries -> Вкл). Плагин не сможет привязать то, чего нет в памяти.

**В: Как запретить плагину ломать мастер-компоненты или игнорировать инстансы?**  
О: Для таких случаев в настройках есть отдельный тумблер **"Ignore instances"** (Игнорировать экземпляры).

**В: Куда писать о багах или идеях?**  
О: Добро пожаловать в репозиторий проекта на GitHub: [extreez/figma-token-linker](https://github.com/extreez/figma-token-linker).

---
*Created with ❤️ for Figma Community.*