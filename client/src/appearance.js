export const MODULE_META = [
  { id: 'docs', label: 'Word', shortLabel: 'Word', exportLabel: '.docx' },
  { id: 'sheets', label: 'Sheets', shortLabel: 'Sheets', exportLabel: '.xlsx' },
  { id: 'slides', label: 'PowerPoint', shortLabel: 'PowerPoint', exportLabel: '.pptx' },
  { id: 'emergency', label: 'Notes', shortLabel: 'Notes', exportLabel: 'Print' },
];

export const FONT_OPTIONS = [
  { id: 'inter', label: 'Modern Sans (Inter / Segoe)', value: "'Segoe UI', Inter, system-ui, -apple-system, sans-serif" },
  { id: 'arial', label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { id: 'calibri', label: 'Calibri', value: "Calibri, 'Gill Sans', sans-serif" },
  { id: 'verdana', label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { id: 'georgia', label: 'Georgia (Serif)', value: 'Georgia, Cambria, serif' },
  { id: 'times', label: 'Times New Roman', value: "'Times New Roman', Times, serif" },
  { id: 'trebuchet', label: 'Trebuchet MS', value: "'Trebuchet MS', Helvetica, sans-serif" },
  { id: 'mono', label: 'Courier / Monospace', value: "'Courier New', Consolas, monospace" },
];

export const COLOR_SWATCHES = [
  { name: 'Ink', value: '#0f172a' },
  { name: 'Slate', value: '#334155' },
  { name: 'Royal Blue', value: '#1d4ed8' },
  { name: 'Indigo', value: '#4338ca' },
  { name: 'Emerald', value: '#047857' },
  { name: 'Teal', value: '#0f766e' },
  { name: 'Amber', value: '#b45309' },
  { name: 'Crimson', value: '#b91c1c' },
  { name: 'Purple', value: '#7e22ce' },
];

export const DEFAULT_MODULE_APPEARANCE = {
  docs: {
    fontFamily: FONT_OPTIONS[0].value,
    fontSize: 15,
    textColor: '#0f172a',
    accentColor: '#2563eb',
    bgColor: '#ffffff',
  },
  sheets: {
    fontFamily: FONT_OPTIONS[1].value,
    fontSize: 13,
    textColor: '#0f172a',
    accentColor: '#059669',
    bgColor: '#ffffff',
  },
  slides: {
    fontFamily: FONT_OPTIONS[6].value,
    fontSize: 16,
    textColor: '#1e293b',
    accentColor: '#d97706',
    bgColor: '#ffffff',
  },
  emergency: {
    fontFamily: FONT_OPTIONS[0].value,
    fontSize: 14,
    textColor: '#0f172a',
    accentColor: '#dc2626',
    bgColor: '#ffffff',
  },
};

export const APPEARANCE_STORAGE_KEY = 'grace_office_appearance_v1';

export function loadAppearance() {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_MODULE_APPEARANCE);
    const parsed = JSON.parse(raw);
    const merged = structuredClone(DEFAULT_MODULE_APPEARANCE);
    for (const key of Object.keys(DEFAULT_MODULE_APPEARANCE)) {
      if (parsed?.[key] && typeof parsed[key] === 'object') {
        merged[key] = { ...merged[key], ...parsed[key] };
      }
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_MODULE_APPEARANCE);
  }
}

export function saveAppearance(settings) {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

export function getModuleLabel(modId) {
  return MODULE_META.find((m) => m.id === modId)?.label || modId;
}
