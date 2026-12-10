(() => {
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const FACILITIES = {
    gym: {
      id: 'gym',
      label: 'gym',
      title: 'Gym',
      defaultDate: '2026-12-10',
      defaultTime: '07:00 PM - 08:00 PM',
      defaultSlot: 'slot 1',
      editableSlot: true,
      hint: 'Tap title, date, time, or slot',
    },
    tennis: {
      id: 'tennis',
      label: 'tennis',
      title: 'Tennis',
      defaultDate: '2026-12-11',
      defaultTime: '06:00 PM - 07:00 PM',
      defaultSlot: 'court 1',
      editableSlot: false,
      hint: 'Tap title, date, or time',
    },
  };

  const ACTIVE_TAB_STORAGE_KEY = 'icondo:active-tab';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function normalizeText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function formatHour12(hour24) {
    const normalized = ((hour24 % 24) + 24) % 24;
    const meridiem = normalized >= 12 ? 'PM' : 'AM';
    const hour12 = normalized % 12 === 0 ? 12 : normalized % 12;
    return `${pad2(hour12)}:00 ${meridiem}`;
  }

  function buildHourlyTimeSlots(startHour, lastStartHour) {
    const slots = [];
    for (let hour = startHour; hour <= lastStartHour; hour += 1) {
      slots.push(`${formatHour12(hour)} - ${formatHour12(hour + 1)}`);
    }
    return slots;
  }

  const TIME_SLOTS = buildHourlyTimeSlots(6, 23);

  function makeValidDate(year, monthIndex, day) {
    if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, monthIndex, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== monthIndex ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  function parseIsoDate(iso) {
    const match = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    return makeValidDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  function formatDisplayDate(date) {
    return `${WEEKDAYS[date.getDay()]}, ${pad2(date.getDate())} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
  }

  function formatCompactDate(date) {
    return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
  }

  function parseSingleTime(text) {
    const match = normalizeText(text).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3].toUpperCase();
    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
    hours = (hours % 12) + (meridiem === 'PM' ? 12 : 0);
    return {
      compact: `${pad2(hours)}${pad2(minutes)}00`,
      totalMinutes: hours * 60 + minutes,
    };
  }

  function parseTimeRange(text) {
    const parts = normalizeText(text).split(/\s*-\s*/);
    if (parts.length !== 2) return null;
    const start = parseSingleTime(parts[0]);
    const end = parseSingleTime(parts[1]);
    if (!start || !end) return null;
    return { start, end };
  }

  function escapeIcsText(value) {
    return String(value)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function formatUtcTimestamp(date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function buildIcsContent({ id, title, facility, slot, start, end }) {
    const uid = `${id}-${start}@icondo.local`.replace(/[^a-zA-Z0-9@._-]/g, '-');
    const location = `${facility} - ${slot}`;
    const description = `iCondo facility booking: ${facility}, ${slot}`;

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//iCondo//Facility Booking//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatUtcTimestamp(new Date())}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(title)}`,
      `LOCATION:${escapeIcsText(location)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n');
  }

  function insertPlainText(text) {
    if (document.queryCommandSupported && document.queryCommandSupported('insertText')) {
      document.execCommand('insertText', false, text);
      return;
    }
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    selection.deleteFromDocument();
    selection.getRangeAt(0).insertNode(document.createTextNode(text));
    selection.collapseToEnd();
  }

  function createCheckIcon() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'option-check');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const polyline = document.createElementNS(SVG_NS, 'polyline');
    polyline.setAttribute('points', '3.2,8.3 6.5,11.6 12.8,4.6');
    polyline.setAttribute('stroke', 'currentColor');
    polyline.setAttribute('stroke-width', '2');
    polyline.setAttribute('stroke-linecap', 'round');
    polyline.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(polyline);
    return svg;
  }

  function traceRoundedRect(ctx, x, y, width, height, radii) {
    const [tl, tr, br, bl] = radii;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, [tl, tr, br, bl]);
      return;
    }
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + width - tr, y);
    if (tr) ctx.quadraticCurveTo(x + width, y, x + width, y + tr);
    ctx.lineTo(x + width, y + height - br);
    if (br) ctx.quadraticCurveTo(x + width, y + height, x + width - br, y + height);
    ctx.lineTo(x + bl, y + height);
    if (bl) ctx.quadraticCurveTo(x, y + height, x, y + height - bl);
    ctx.lineTo(x, y + tl);
    if (tl) ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  function svgToImage(svgElement, pixelWidth, pixelHeight) {
    const clone = svgElement.cloneNode(true);
    const computedColor = window.getComputedStyle(svgElement).color;
    clone.setAttribute('xmlns', SVG_NS);
    clone.removeAttribute('hidden');

    if (!clone.getAttribute('viewBox')) {
      const baseW = svgElement.getAttribute('width') || Math.round(pixelWidth);
      const baseH = svgElement.getAttribute('height') || Math.round(pixelHeight);
      clone.setAttribute('viewBox', `0 0 ${baseW} ${baseH}`);
    }

    clone.setAttribute('width', String(Math.max(1, Math.round(pixelWidth))));
    clone.setAttribute('height', String(Math.max(1, Math.round(pixelHeight))));

    [clone, ...clone.querySelectorAll('*')].forEach((node) => {
      if (node.getAttribute('fill') === 'currentColor') {
        node.setAttribute('fill', computedColor);
      }
      if (node.getAttribute('stroke') === 'currentColor') {
        node.setAttribute('stroke', computedColor);
      }
    });

    const markup = new XMLSerializer().serializeToString(clone);
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to render SVG icon'));
      img.src = src;
    });
  }

  function collectTextLines(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const rawLines = [];
    let currentLine = null;
    let node = walker.nextNode();

    while (node) {
      const value = node.nodeValue || '';
      let i = 0;
      while (i < value.length) {
        const codePoint = value.codePointAt(i);
        const step = codePoint > 0xffff ? 2 : 1;
        range.setStart(node, i);
        range.setEnd(node, i + step);
        const rects = range.getClientRects();
        const rect = rects.length ? rects[0] : null;
        const ch = value.slice(i, i + step);

        if (rect && (rect.width > 0 || rect.height > 0)) {
          if (!currentLine || Math.abs(rect.top - currentLine.top) > 2) {
            currentLine = { top: rect.top, items: [] };
            rawLines.push(currentLine);
          }
          currentLine.items.push({ node, start: i, end: i + step, ch });
        }
        i += step;
      }
      node = walker.nextNode();
    }

    const lines = [];
    rawLines.forEach((line) => {
      let startIdx = 0;
      let endIdx = line.items.length - 1;
      while (startIdx <= endIdx && /\s/.test(line.items[startIdx].ch)) startIdx += 1;
      while (endIdx >= startIdx && /\s/.test(line.items[endIdx].ch)) endIdx -= 1;
      if (startIdx > endIdx) return;

      const trimmed = line.items.slice(startIdx, endIdx + 1);
      range.setStart(trimmed[0].node, trimmed[0].start);
      range.setEnd(trimmed[trimmed.length - 1].node, trimmed[trimmed.length - 1].end);
      const rect = range.getBoundingClientRect();
      const text = trimmed.map((item) => item.ch).join('');
      if (text) {
        lines.push({ text, rect });
      }
    });

    return lines;
  }

  function drawElementText(ctx, element, originX, originY) {
    const style = window.getComputedStyle(element);
    const lines = collectTextLines(element);
    if (!lines.length) return;

    ctx.save();
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    }

    const align = style.textAlign === 'center'
      ? 'center'
      : (style.textAlign === 'right' || style.textAlign === 'end' ? 'right' : 'left');
    ctx.textAlign = align;

    lines.forEach(({ text, rect }) => {
      let lineText = text;
      if (style.textTransform === 'uppercase') lineText = lineText.toUpperCase();
      else if (style.textTransform === 'lowercase') lineText = lineText.toLowerCase();

      let x = rect.left - originX;
      if (align === 'center') x = (rect.left + rect.right) / 2 - originX;
      else if (align === 'right') x = rect.right - originX;

      const metrics = ctx.measureText(lineText);
      let y;
      if (
        typeof metrics.fontBoundingBoxAscent === 'number' &&
        typeof metrics.fontBoundingBoxDescent === 'number'
      ) {
        ctx.textBaseline = 'alphabetic';
        const fontHeight = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
        y = (rect.top - originY) + (rect.height - fontHeight) / 2 + metrics.fontBoundingBoxAscent;
      } else {
        ctx.textBaseline = 'middle';
        y = (rect.top - originY) + rect.height / 2;
      }

      ctx.fillText(lineText, x, y);
    });

    ctx.restore();
  }

  async function renderScreenToCanvas(screen, scale = 2) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Proceed with available fallback fonts.
      }
    }

    const screenRect = screen.getBoundingClientRect();
    const originX = screenRect.left + screen.clientLeft;
    const originY = screenRect.top + screen.clientTop;
    const width = screen.clientWidth;
    const height = Math.max(screen.clientHeight, screen.scrollHeight);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');

    ctx.scale(scale, scale);

    // 1. Screen background
    ctx.fillStyle = window.getComputedStyle(screen).backgroundColor || '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // 2. Success Banner (inner card + round-capped dashed border)
    const banner = screen.querySelector('.success-banner');
    const bannerInner = screen.querySelector('.banner-inner');
    const bannerBorder = screen.querySelector('.banner-border');

    if (bannerInner) {
      const rect = bannerInner.getBoundingClientRect();
      const innerStyle = window.getComputedStyle(bannerInner);
      const r = parseFloat(innerStyle.borderTopLeftRadius) || 4;
      ctx.save();
      ctx.fillStyle = innerStyle.backgroundColor;
      traceRoundedRect(ctx, rect.left - originX, rect.top - originY, rect.width, rect.height, [r, r, r, r]);
      ctx.fill();
      ctx.restore();
    }

    if (banner && bannerBorder) {
      const rect = banner.getBoundingClientRect();
      ctx.save();
      ctx.strokeStyle = window.getComputedStyle(bannerBorder).color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([3.1, 6.1]);
      traceRoundedRect(ctx, rect.left - originX, rect.top - originY, rect.width, rect.height, [6, 6, 6, 6]);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Bottom CTA Button background
    const ctaButton = screen.querySelector('.cta-button');
    if (ctaButton) {
      const rect = ctaButton.getBoundingClientRect();
      const ctaStyle = window.getComputedStyle(ctaButton);
      const rTop = parseFloat(ctaStyle.borderTopLeftRadius) || 10;
      ctx.save();
      ctx.fillStyle = ctaStyle.backgroundColor;
      traceRoundedRect(ctx, rect.left - originX, rect.top - originY, rect.width, rect.height, [rTop, rTop, 0, 0]);
      ctx.fill();
      ctx.restore();
    }

    // 4. Visible inline SVG icons
    const iconSvgs = Array.from(
      screen.querySelectorAll('.back-button svg, .info-icon svg:not([hidden]), .cta-button svg'),
    );
    const loadedIcons = await Promise.all(
      iconSvgs.map(async (svg) => {
        const rect = svg.getBoundingClientRect();
        const img = await svgToImage(svg, rect.width * scale, rect.height * scale);
        return { img, rect };
      }),
    );
    loadedIcons.forEach(({ img, rect }) => {
      ctx.drawImage(img, rect.left - originX, rect.top - originY, rect.width, rect.height);
    });

    // 5. Visible text nodes
    const textElements = screen.querySelectorAll([
      '.header-title-text',
      '.banner-heading',
      '.banner-subheading',
      '.section-label',
      '[data-booking-date]',
      '[data-booking-time]',
      '[data-facility-name]',
      '[data-slot-editable]:not([hidden])',
      '[data-slot-static]:not([hidden])',
      '.cta-label',
    ].join(', '));
    textElements.forEach((el) => drawElementText(ctx, el, originX, originY));

    return canvas;
  }

  function triggerDownload(url, filename, shouldRevoke = false) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (shouldRevoke) {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function storageKeyForTab(tabId) {
    return `icondo:state:${tabId}`;
  }

  function loadTabState(tabId) {
    const config = FACILITIES[tabId];
    const base = {
      date: config.defaultDate,
      time: config.defaultTime,
      slot: config.defaultSlot,
    };

    try {
      const raw = window.localStorage.getItem(storageKeyForTab(tabId));
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;

      if (typeof parsed.date === 'string' && parseIsoDate(parsed.date)) {
        base.date = parsed.date;
      }
      if (typeof parsed.time === 'string' && TIME_SLOTS.includes(parsed.time)) {
        base.time = parsed.time;
      }
      if (config.editableSlot && typeof parsed.slot === 'string') {
        const cleanedSlot = normalizeText(parsed.slot);
        if (cleanedSlot) base.slot = cleanedSlot;
      }
    } catch {
      // Ignore storage / JSON errors.
    }

    return base;
  }

  function isTabDirty(tabId, state) {
    const config = FACILITIES[tabId];
    return (
      state.date !== config.defaultDate ||
      state.time !== config.defaultTime ||
      (config.editableSlot && state.slot !== config.defaultSlot)
    );
  }

  function saveTabState(tabId, state) {
    const config = FACILITIES[tabId];
    const dirty = isTabDirty(tabId, state);
    try {
      if (!dirty) {
        window.localStorage.removeItem(storageKeyForTab(tabId));
      } else {
        const payload = { date: state.date, time: state.time };
        if (config.editableSlot) payload.slot = state.slot;
        window.localStorage.setItem(storageKeyForTab(tabId), JSON.stringify(payload));
      }
    } catch {
      // Ignore storage errors.
    }
  }

  function resolveInitialTab() {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryTab = (params.get('tab') || '').toLowerCase();
      if (FACILITIES[queryTab]) return queryTab;
    } catch {
      // Ignore URL parsing issues.
    }

    const hashTab = window.location.hash.replace(/^#/, '').toLowerCase();
    if (FACILITIES[hashTab]) return hashTab;

    try {
      const savedTab = (window.localStorage.getItem(ACTIVE_TAB_STORAGE_KEY) || '').toLowerCase();
      if (FACILITIES[savedTab]) return savedTab;
    } catch {
      // Ignore storage errors.
    }

    return 'gym';
  }

  function init() {
    const screen = document.querySelector('[data-booking]');
    if (!screen) return;

    const backButton = screen.querySelector('[data-action="back"]');
    const facilityTrigger = screen.querySelector('[data-action="toggle-facility-menu"]');
    const facilityMenu = screen.querySelector('[data-facility-menu]');
    const facilityOptions = Array.from(screen.querySelectorAll('[data-facility-option]'));
    const headerTitle = screen.querySelector('[data-header-title]');

    const dateDisplay = screen.querySelector('[data-booking-date]');
    const dateInput = screen.querySelector('[data-date-input]');

    const timeTrigger = screen.querySelector('[data-action="toggle-time-menu"]');
    const timeDisplay = screen.querySelector('[data-booking-time]');
    const timeMenu = screen.querySelector('[data-time-menu]');

    const facilityIcons = Array.from(screen.querySelectorAll('[data-facility-icon]'));
    const facilityName = screen.querySelector('[data-facility-name]');
    const slotEditable = screen.querySelector('[data-slot-editable]');
    const slotStatic = screen.querySelector('[data-slot-static]');

    const editBar = screen.querySelector('[data-edit-bar]');
    const doneButton = screen.querySelector('[data-action="done-editing"]');
    const calendarButton = screen.querySelector('[data-action="add-to-calendar"]');
    const resetButton = document.querySelector('[data-action="reset"]');
    const exportButton = document.querySelector('[data-action="export-image"]');
    const controlsHint = document.querySelector('[data-controls-hint]');
    const toast = screen.querySelector('[data-toast]');

    // Populate time slot menu options
    const timeOptions = TIME_SLOTS.map((slotLabel) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown-option';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');
      btn.dataset.timeOption = slotLabel;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = slotLabel;
      btn.appendChild(labelSpan);
      btn.appendChild(createCheckIcon());

      timeMenu.appendChild(btn);
      return btn;
    });

    const states = {
      gym: loadTabState('gym'),
      tennis: loadTabState('tennis'),
    };
    let activeTab = resolveInitialTab();
    let openMenuName = null;
    let preFocusSlot = states.gym.slot;
    let isExporting = false;
    let toastTimer = null;

    function hideToast() {
      if (!toast) return;
      window.clearTimeout(toastTimer);
      toast.classList.remove('is-visible');
    }

    function showToast(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add('is-visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toast.classList.remove('is-visible');
      }, 2200);
    }

    function updateResetVisibility() {
      if (!resetButton) return;
      resetButton.hidden = !isTabDirty(activeTab, states[activeTab]);
    }

    function closeAllMenus({ restoreFocus = false } = {}) {
      const previous = openMenuName;
      openMenuName = null;

      if (facilityMenu && facilityTrigger) {
        facilityMenu.classList.remove('is-open');
        facilityTrigger.setAttribute('aria-expanded', 'false');
      }
      if (timeMenu && timeTrigger) {
        timeMenu.classList.remove('is-open');
        timeTrigger.setAttribute('aria-expanded', 'false');
      }

      if (restoreFocus) {
        if (previous === 'facility' && facilityTrigger) facilityTrigger.focus();
        else if (previous === 'time' && timeTrigger) timeTrigger.focus();
      }
    }

    function openMenu(name) {
      if (document.activeElement === slotEditable) {
        slotEditable.blur();
      }
      hideToast();

      const wasOpen = openMenuName === name;
      closeAllMenus();
      if (wasOpen) return;

      openMenuName = name;
      if (name === 'facility' && facilityMenu && facilityTrigger) {
        facilityMenu.classList.add('is-open');
        facilityTrigger.setAttribute('aria-expanded', 'true');
        const selected = facilityOptions.find((opt) => opt.dataset.facilityOption === activeTab);
        if (selected) selected.focus();
      } else if (name === 'time' && timeMenu && timeTrigger) {
        timeMenu.classList.add('is-open');
        timeTrigger.setAttribute('aria-expanded', 'true');
        const currentTime = states[activeTab].time;
        const selected = timeOptions.find((opt) => opt.dataset.timeOption === currentTime);
        if (selected) {
          timeMenu.scrollTop = selected.offsetTop - (timeMenu.clientHeight - selected.offsetHeight) / 2;
          selected.focus({ preventScroll: true });
        }
      }
    }

    function render() {
      const config = FACILITIES[activeTab];
      const state = states[activeTab];

      screen.dataset.activeTab = activeTab;
      document.title = `Booking Successful - ${config.title} | iCondo`;

      if (headerTitle) {
        headerTitle.textContent = config.label;
      }

      facilityOptions.forEach((opt) => {
        opt.setAttribute('aria-selected', String(opt.dataset.facilityOption === activeTab));
      });

      const parsedDate = parseIsoDate(state.date) || parseIsoDate(config.defaultDate);
      if (dateDisplay && parsedDate) {
        dateDisplay.textContent = formatDisplayDate(parsedDate);
        dateDisplay.setAttribute('datetime', state.date);
      }
      if (dateInput && dateInput.value !== state.date) {
        dateInput.value = state.date;
      }

      if (timeDisplay) {
        timeDisplay.textContent = state.time;
      }
      timeOptions.forEach((opt) => {
        opt.setAttribute('aria-selected', String(opt.dataset.timeOption === state.time));
      });

      facilityIcons.forEach((svg) => {
        svg.toggleAttribute('hidden', svg.dataset.facilityIcon !== activeTab);
      });

      if (facilityName) {
        facilityName.textContent = config.label;
      }

      if (config.editableSlot) {
        if (slotEditable) {
          slotEditable.hidden = false;
          if (document.activeElement !== slotEditable && slotEditable.textContent !== state.slot) {
            slotEditable.textContent = state.slot;
          }
        }
        if (slotStatic) {
          slotStatic.hidden = true;
        }
      } else {
        if (slotEditable) {
          slotEditable.hidden = true;
        }
        if (slotStatic) {
          slotStatic.hidden = false;
          slotStatic.textContent = config.defaultSlot;
        }
      }

      if (controlsHint) {
        controlsHint.textContent = config.hint;
      }

      updateResetVisibility();
    }

    function switchTab(nextTab, { updateHash = true } = {}) {
      if (!FACILITIES[nextTab]) return;
      if (document.activeElement === slotEditable) {
        slotEditable.blur();
      }
      activeTab = nextTab;
      try {
        window.localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, activeTab);
      } catch {
        // Ignore storage errors.
      }
      if (updateHash) {
        try {
          window.history.replaceState(null, '', `#${activeTab}`);
        } catch {
          // Ignore replaceState issues under restricted origins.
        }
      }
      closeAllMenus();
      render();
    }

    function handleMenuKeydown(event, options) {
      const currentIndex = options.indexOf(document.activeElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % options.length;
        options[nextIndex].focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const nextIndex = currentIndex <= 0 ? options.length - 1 : currentIndex - 1;
        options[nextIndex].focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        options[0].focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        options[options.length - 1].focus();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeAllMenus({ restoreFocus: true });
      }
    }

    // Facility switcher events
    if (facilityTrigger) {
      facilityTrigger.addEventListener('click', (event) => {
        event.stopPropagation();
        openMenu('facility');
      });
    }

    facilityOptions.forEach((opt) => {
      opt.addEventListener('click', (event) => {
        event.stopPropagation();
        switchTab(opt.dataset.facilityOption);
      });
    });

    if (facilityMenu) {
      facilityMenu.addEventListener('keydown', (event) => handleMenuKeydown(event, facilityOptions));
    }

    // Date selector events
    if (dateInput) {
      dateInput.addEventListener('click', () => {
        closeAllMenus();
        if (document.activeElement === slotEditable) {
          slotEditable.blur();
        }
        try {
          if (typeof dateInput.showPicker === 'function') {
            dateInput.showPicker();
          }
        } catch {
          // Fallback to native date input click handling.
        }
      });

      dateInput.addEventListener('change', () => {
        const value = dateInput.value;
        if (!parseIsoDate(value)) {
          dateInput.value = states[activeTab].date;
          return;
        }
        states[activeTab].date = value;
        saveTabState(activeTab, states[activeTab]);
        render();
      });
    }

    // Time menu selector events
    if (timeTrigger) {
      timeTrigger.addEventListener('click', (event) => {
        event.stopPropagation();
        openMenu('time');
      });
    }

    timeOptions.forEach((opt) => {
      opt.addEventListener('click', (event) => {
        event.stopPropagation();
        states[activeTab].time = opt.dataset.timeOption;
        saveTabState(activeTab, states[activeTab]);
        closeAllMenus();
        render();
      });
    });

    if (timeMenu) {
      timeMenu.addEventListener('keydown', (event) => handleMenuKeydown(event, timeOptions));
    }

    // Close open menus on outside click or Escape
    document.addEventListener('click', (event) => {
      if (!openMenuName) return;
      const target = event.target;
      const inFacility = (facilityMenu && facilityMenu.contains(target)) ||
        (facilityTrigger && facilityTrigger.contains(target));
      const inTime = (timeMenu && timeMenu.contains(target)) ||
        (timeTrigger && timeTrigger.contains(target));
      if (!inFacility && !inTime) {
        closeAllMenus();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && openMenuName) {
        closeAllMenus({ restoreFocus: true });
      }
    });

    // Gym-only editable slot events
    if (slotEditable) {
      slotEditable.addEventListener('focus', () => {
        closeAllMenus();
        hideToast();
        preFocusSlot = normalizeText(slotEditable.textContent) || states.gym.slot;
        if (editBar) editBar.classList.add('is-visible');
      });

      slotEditable.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          slotEditable.blur();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          slotEditable.textContent = preFocusSlot || FACILITIES.gym.defaultSlot;
          states.gym.slot = slotEditable.textContent;
          saveTabState('gym', states.gym);
          updateResetVisibility();
          slotEditable.blur();
        }
      });

      slotEditable.addEventListener('paste', (event) => {
        event.preventDefault();
        const raw = (event.clipboardData || window.clipboardData)?.getData('text/plain') || '';
        insertPlainText(raw.replace(/\r?\n+/g, ' '));
      });

      slotEditable.addEventListener('input', () => {
        const cleaned = normalizeText(slotEditable.textContent);
        if (cleaned) {
          states.gym.slot = cleaned;
          saveTabState('gym', states.gym);
        }
        updateResetVisibility();
      });

      slotEditable.addEventListener('blur', () => {
        const cleaned = normalizeText(slotEditable.textContent);
        const nextSlot = cleaned || preFocusSlot || FACILITIES.gym.defaultSlot;
        if (slotEditable.textContent !== nextSlot) {
          slotEditable.textContent = nextSlot;
        }
        states.gym.slot = nextSlot;
        saveTabState('gym', states.gym);
        updateResetVisibility();
        if (editBar) editBar.classList.remove('is-visible');
      });
    }

    if (doneButton) {
      doneButton.addEventListener('pointerdown', (event) => event.preventDefault());
      doneButton.addEventListener('click', () => {
        if (slotEditable) slotEditable.blur();
      });
    }

    // Reset active tab to defaults
    if (resetButton) {
      resetButton.addEventListener('pointerdown', (event) => event.preventDefault());
      resetButton.addEventListener('click', () => {
        const config = FACILITIES[activeTab];
        closeAllMenus();
        states[activeTab] = {
          date: config.defaultDate,
          time: config.defaultTime,
          slot: config.defaultSlot,
        };
        if (activeTab === 'gym' && slotEditable) {
          preFocusSlot = config.defaultSlot;
          slotEditable.textContent = config.defaultSlot;
          if (document.activeElement === slotEditable) {
            slotEditable.blur();
          }
        }
        saveTabState(activeTab, states[activeTab]);
        render();
        showToast('Reset to default');
      });
    }

    // Calendar (.ics) export for active tab
    function downloadCalendarEvent() {
      closeAllMenus();
      if (document.activeElement === slotEditable) {
        slotEditable.blur();
      }

      const config = FACILITIES[activeTab];
      const state = states[activeTab];
      const startDate = parseIsoDate(state.date) || parseIsoDate(config.defaultDate);
      const range = parseTimeRange(state.time) || parseTimeRange(config.defaultTime);
      if (!startDate || !range) return;

      const endDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      if (range.end.totalMinutes < range.start.totalMinutes) {
        endDate.setDate(endDate.getDate() + 1);
      }

      const slot = config.editableSlot ? state.slot : config.defaultSlot;
      const ics = buildIcsContent({
        id: config.id,
        title: `${config.title} Booking (${slot})`,
        facility: config.label,
        slot,
        start: `${formatCompactDate(startDate)}T${range.start.compact}`,
        end: `${formatCompactDate(endDate)}T${range.end.compact}`,
      });

      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const filename = `icondo-${config.id}.ics`;
      triggerDownload(url, filename, true);
      showToast(`Saved ${filename}`);
    }

    // High-DPI PNG export for active tab
    async function exportScreenImage() {
      if (isExporting) return;
      isExporting = true;
      if (exportButton) exportButton.disabled = true;

      try {
        closeAllMenus();
        if (document.activeElement === slotEditable) {
          slotEditable.blur();
        }
        if (editBar) editBar.classList.remove('is-visible');
        hideToast();

        await new Promise((resolve) => window.requestAnimationFrame(resolve));

        const canvas = await renderScreenToCanvas(screen, 2);
        const filename = `icondo-${activeTab}.png`;

        const blob = await new Promise((resolve) => {
          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob((result) => resolve(result), 'image/png');
          } else {
            resolve(null);
          }
        });

        if (blob) {
          const url = URL.createObjectURL(blob);
          triggerDownload(url, filename, true);
        } else {
          triggerDownload(canvas.toDataURL('image/png'), filename, false);
        }

        showToast(`Saved ${filename}`);
      } catch {
        showToast('Could not export image');
      } finally {
        isExporting = false;
        if (exportButton) exportButton.disabled = false;
      }
    }

    if (calendarButton) {
      calendarButton.addEventListener('click', downloadCalendarEvent);
    }

    if (exportButton) {
      exportButton.addEventListener('click', exportScreenImage);
    }

    if (backButton) {
      backButton.addEventListener('click', () => {
        closeAllMenus();
        if (window.history.length > 1) {
          window.history.back();
        } else {
          showToast('Back action triggered');
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const hashTab = window.location.hash.replace(/^#/, '').toLowerCase();
      if (FACILITIES[hashTab] && hashTab !== activeTab) {
        switchTab(hashTab, { updateHash: false });
      }
    });

    window.addEventListener('storage', (event) => {
      if (event.key === storageKeyForTab('gym') && document.activeElement !== slotEditable) {
        states.gym = loadTabState('gym');
        if (activeTab === 'gym') render();
      } else if (event.key === storageKeyForTab('tennis')) {
        states.tennis = loadTabState('tennis');
        if (activeTab === 'tennis') render();
      }
    });

    render();
  }

  // Always open at the top so the helper bar below the screen stays hidden.
  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }

  init();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Offline support is optional (e.g. unavailable over file://).
      });
    });
  }
})();
