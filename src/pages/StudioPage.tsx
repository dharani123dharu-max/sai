import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  ImageDown,
  Loader2,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildStarterTemplateSvg,
  getDimensionsForRatio,
  normalizeHex,
  sanitizeSvg,
  serializeSvgElement,
} from '../lib/svgUtils';
import {
  POSTER_PALETTES,
  POSTER_TEMPLATES,
  type PosterTemplateId,
} from '../lib/categoryArt';
import { TemplateMiniPreview } from '../components/SchemeArtwork';
import { ALL_ASPECT_RATIOS, formatInr, LIMITS } from '../lib/validation';
import { deletePosterDraft, fetchPosters, savePosterDraft } from '../lib/store';
import { formatFirestoreUserMessage } from '../lib/firebase';
import type { AspectRatio, PosterDraft, PosterSource, Scheme } from '../types';

interface LayerInfo {
  uid: string;
  label: string;
  visible: boolean;
  childCount: number;
  domIndex: number;
}

interface TextItem {
  uid: string;
  value: string;
  fontSize: number;
  fill: string;
  layerLabel: string;
}

interface ColorEntry {
  hex: string;
  count: number;
}

const CIVIC_PALETTES = POSTER_PALETTES;

function buildDefaultPrompt(scheme: Scheme | null): string {
  if (!scheme) {
    return 'Public welfare scheme awareness poster for a Tamil Nadu e-Sevai helpdesk camp. Include clean headline space, key eligibility summary, document checklist, and helpline footer.';
  }
  return `Civic awareness poster for ${scheme.nameEn} (${scheme.level === 'state' ? 'Tamil Nadu' : 'Central India'}). Highlight benefit: ${scheme.benefitEn}. Include eligibility (ages ${scheme.minAge}-${scheme.maxAge}, income up to ${formatInr(scheme.maxIncome)}), a short document checklist, and helpline ${scheme.helpline || '1100'}. Flat geometric editorial illustration, crisp institutional typography.`;
}

function getLayerDisplayName(el: Element, fallbackIdx: number): string {
  const explicit = el.getAttribute('data-layer-name') || el.getAttribute('inkscape:label') || el.getAttribute('id');
  if (explicit && explicit.trim()) {
    return explicit.replace(/[_-]+/g, ' ').trim().slice(0, 40);
  }
  return `Layer ${fallbackIdx + 1}`;
}

export function StudioPage() {
  const { lang, user, authReady, schemes, signInWithGoogle, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const initialSchemeSlug = searchParams.get('scheme') || schemes[0]?.slug || '';
  const initialPosterId = searchParams.get('poster') || '';

  const [selectedSchemeSlug, setSelectedSchemeSlug] = useState(initialSchemeSlug);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('3:4');
  const [posterLang, setPosterLang] = useState<'en' | 'ta' | 'bilingual'>('en');
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [source, setSource] = useState<PosterSource>('template');
  const [activeDraftId, setActiveDraftId] = useState<string | undefined>(undefined);

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'svg' | 'preview'>('svg');

  // Canvas & history state
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [originalSvg, setOriginalSvg] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number>(100);
  const [hasSvg, setHasSvg] = useState(false);

  // Inspected DOM state
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [selectedLayerUid, setSelectedLayerUid] = useState<string | null>(null);
  const [textItems, setTextItems] = useState<TextItem[]>([]);
  const [selectedTextUid, setSelectedTextUid] = useState<string | null>(null);
  const [colors, setColors] = useState<ColorEntry[]>([]);
  const [inspectorTab, setInspectorTab] = useState<'text' | 'colors'>('text');

  // Saved drafts from Firestore
  const [drafts, setDrafts] = useState<PosterDraft[]>([]);
  const [draftsLoading, setDraftsLoading] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [activePaletteIdx, setActivePaletteIdx] = useState(0);
  const originalPaletteRef = useRef(0);
  const [templateId, setTemplateId] = useState<PosterTemplateId>('heritage_arch');

  const selectedScheme = useMemo(
    () => schemes.find((s) => s.slug === selectedSchemeSlug) ?? null,
    [schemes, selectedSchemeSlug],
  );

  const getMountedSvg = useCallback((): SVGSVGElement | null => {
    return stageRef.current?.querySelector('svg') ?? null;
  }, []);

  const syncFromDom = useCallback(
    (overrideLayerUid?: string | null) => {
      const svg = getMountedSvg();
      if (!svg) {
        setLayers([]);
        setTextItems([]);
        setColors([]);
        setHasSvg(false);
        return;
      }
      setHasSvg(true);

      // Assign stable internal IDs to top-level <g> layers
      const groupEls = Array.from(svg.children).filter(
        (child) => child.tagName.toLowerCase() === 'g',
      );
      const nextLayers: LayerInfo[] = groupEls.map((g, idx) => {
        let uid = g.getAttribute('data-sf-layer');
        if (!uid) {
          uid = `sf-l-${idx}-${Math.random().toString(36).slice(2, 6)}`;
          g.setAttribute('data-sf-layer', uid);
        }
        const visible = g.getAttribute('display') !== 'none' && (g as SVGElement).style.display !== 'none';
        return {
          uid,
          label: getLayerDisplayName(g, idx),
          visible,
          childCount: g.children.length,
          domIndex: idx,
        };
      });

      const activeLayer =
        overrideLayerUid !== undefined
          ? overrideLayerUid
          : selectedLayerUid && nextLayers.some((l) => l.uid === selectedLayerUid)
            ? selectedLayerUid
            : null;

      // Update selection outline attribute
      groupEls.forEach((g) => {
        if (activeLayer && g.getAttribute('data-sf-layer') === activeLayer) {
          g.setAttribute('data-sf-selected', 'true');
        } else {
          g.removeAttribute('data-sf-selected');
        }
      });

      // Determine inspection scope (selected layer or entire SVG)
      const scopeEl: Element =
        (activeLayer ? groupEls.find((g) => g.getAttribute('data-sf-layer') === activeLayer) : null) ??
        svg;

      // Extract editable <text> elements
      const textEls = Array.from(scopeEl.querySelectorAll('text'));
      const nextTexts: TextItem[] = textEls.map((el, idx) => {
        let uid = el.getAttribute('data-sf-text');
        if (!uid) {
          uid = `sf-t-${idx}-${Math.random().toString(36).slice(2, 6)}`;
          el.setAttribute('data-sf-text', uid);
        }
        const parentGroup = el.closest('svg > g');
        const layerLabel = parentGroup
          ? getLayerDisplayName(parentGroup, groupEls.indexOf(parentGroup))
          : 'Canvas';
        const rawSize =
          el.getAttribute('font-size') ||
          (el as SVGElement).style.fontSize ||
          window.getComputedStyle(el).fontSize ||
          '18';
        const parsedSize = Math.max(8, Math.min(180, Math.round(parseFloat(rawSize) || 18)));
        const rawFill =
          el.getAttribute('fill') || (el as SVGElement).style.fill || '#0F172A';
        return {
          uid,
          value: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
          fontSize: parsedSize,
          fill: normalizeHex(rawFill) || '#0F172A',
          layerLabel,
        };
      });

      // Extract unique fill/stroke hex colors
      const counts = new Map<string, number>();
      const shapeEls = Array.from(
        scopeEl.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line, text'),
      );
      for (const el of shapeEls) {
        const candidates = [
          el.getAttribute('fill'),
          el.getAttribute('stroke'),
          (el as SVGElement).style.fill,
          (el as SVGElement).style.stroke,
        ];
        for (const c of candidates) {
          const hex = normalizeHex(c);
          if (hex) counts.set(hex, (counts.get(hex) ?? 0) + 1);
        }
      }
      const nextColors: ColorEntry[] = Array.from(counts.entries())
        .map(([hex, count]) => ({ hex, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 16);

      // Reverse layer list for UI (topmost painted layer first)
      setLayers([...nextLayers].reverse());
      setSelectedLayerUid(activeLayer);
      setTextItems(nextTexts);
      setColors(nextColors);
    },
    [getMountedSvg, selectedLayerUid],
  );

  const mountSanitizedSvg = useCallback(
    (rawSvg: string, options?: { recordOriginal?: boolean; clearHistory?: boolean }) => {
      const container = stageRef.current;
      if (!container) return false;
      const sanitized = sanitizeSvg(rawSvg);
      if (!sanitized || !sanitized.includes('<svg')) return false;

      const parser = new DOMParser();
      const doc = parser.parseFromString(sanitized, 'image/svg+xml');
      const parsedSvg = doc.querySelector('svg');
      if (!parsedSvg || doc.querySelector('parsererror')) return false;

      // Ensure responsive viewBox
      if (!parsedSvg.getAttribute('viewBox')) {
        const w = parseFloat(parsedSvg.getAttribute('width') || '800') || 800;
        const h = parseFloat(parsedSvg.getAttribute('height') || '800') || 800;
        parsedSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      }

      // If the SVG has no direct <g> wrappers, wrap non-defs visuals into a single layer so layer controls work
      const directGroups = Array.from(parsedSvg.children).filter(
        (c) => c.tagName.toLowerCase() === 'g',
      );
      if (directGroups.length === 0) {
        const wrapper = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
        wrapper.setAttribute('id', 'Artwork_Layer');
        wrapper.setAttribute('data-layer-name', 'Artwork Layer');
        const movable = Array.from(parsedSvg.children).filter(
          (c) => !['defs', 'title', 'desc', 'style', 'metadata'].includes(c.tagName.toLowerCase()),
        );
        movable.forEach((node) => wrapper.appendChild(node));
        parsedSvg.appendChild(wrapper);
      }

      const imported = document.importNode(parsedSvg, true);
      container.replaceChildren(imported);
      if (options?.recordOriginal) setOriginalSvg(sanitized);
      if (options?.clearHistory) setHistory([]);
      setSelectedTextUid(null);
      syncFromDom(null);
      return true;
    },
    [syncFromDom],
  );

  const pushHistory = useCallback(() => {
    const svg = getMountedSvg();
    if (!svg) return;
    const snap = serializeSvgElement(svg);
    setHistory((prev) => [...prev.slice(-14), snap]);
  }, [getMountedSvg]);

  // Initial load: populate starter template for quick editing
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current || schemes.length === 0) return;
    initializedRef.current = true;
    const scheme = schemes.find((s) => s.slug === initialSchemeSlug) ?? schemes[0] ?? null;
    setSelectedSchemeSlug(scheme?.slug ?? '');
    setTitle(scheme ? (lang === 'ta' ? scheme.nameTa : scheme.nameEn) : 'Scheme Awareness Poster');
    setPrompt(buildDefaultPrompt(scheme));
    const starter = buildStarterTemplateSvg(scheme, '3:4', lang, 'heritage_arch', 0);
    mountSanitizedSvg(starter, { recordOriginal: true, clearHistory: true });
  }, [initialSchemeSlug, lang, mountSanitizedSvg, schemes]);

  // Load saved drafts when signed in
  const loadDrafts = useCallback(async () => {
    if (!user || !user.emailVerified) {
      setDrafts([]);
      return;
    }
    setDraftsLoading(true);
    try {
      const items = await fetchPosters(user.uid);
      setDrafts(items);
      if (initialPosterId) {
        const match = items.find((d) => d.id === initialPosterId);
        if (match) {
          setTitle(match.title);
          setSelectedSchemeSlug(match.schemeId);
          setAspectRatio(match.aspectRatio);
          setSource(match.source);
          setPrompt(match.prompt);
          setActiveDraftId(match.id);
          setPreviewDataUrl(null);
          setViewMode('svg');
          mountSanitizedSvg(match.svgContent, { recordOriginal: true, clearHistory: true });
        }
      }
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setDraftsLoading(false);
    }
  }, [initialPosterId, lang, mountSanitizedSvg, showToast, user]);

  useEffect(() => {
    if (!authReady) return;
    void loadDrafts();
  }, [authReady, loadDrafts]);

  function handleSchemeChange(slug: string) {
    setSelectedSchemeSlug(slug);
    const scheme = schemes.find((s) => s.slug === slug) ?? null;
    setPrompt(buildDefaultPrompt(scheme));
    if (scheme) {
      setTitle(lang === 'ta' ? scheme.nameTa : scheme.nameEn);
    }
  }

  function handleLoadTemplate(nextTemplateId?: PosterTemplateId, nextPaletteIdx?: number) {
    const chosenTemplate = nextTemplateId ?? templateId;
    const chosenPalette = nextPaletteIdx ?? activePaletteIdx;
    setTemplateId(chosenTemplate);
    setActivePaletteIdx(chosenPalette);
    originalPaletteRef.current = chosenPalette;
    setGenError(null);
    setPreviewDataUrl(null);
    setViewMode('svg');
    setSource('template');
    setActiveDraftId(undefined);
    const templateLang = posterLang === 'ta' ? 'ta' : 'en';
    const svg = buildStarterTemplateSvg(selectedScheme, aspectRatio, templateLang, chosenTemplate, chosenPalette);
    mountSanitizedSvg(svg, { recordOriginal: true, clearHistory: true });
    if (selectedScheme) {
      setTitle(lang === 'ta' ? selectedScheme.nameTa : selectedScheme.nameEn);
    }
  }

  async function handleGenerateAi() {
    setGenError(null);
    const trimmed = prompt.trim();
    if (trimmed.length < 6) {
      setGenError(
        lang === 'ta'
          ? 'குறைந்தது 6 எழுத்துகள் கொண்ட விளக்கத்தை உள்ளிடவும்.'
          : 'Enter a prompt of at least 6 characters.',
      );
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch('/api/studio/generate-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          aspectRatio,
          schemeTitle: selectedScheme?.nameEn ?? '',
          language: posterLang,
        }),
      });
      let data: {
        svg?: string;
        previewDataUrl?: string | null;
        message?: string;
        error?: string;
      } = {};
      try {
        data = (await response.json()) as typeof data;
      } catch {
        data = {};
      }

      if (!response.ok || !data.svg) {
        setGenError(
          data.message ||
            data.error ||
            'Nano Banana 3 did not return an editable SVG. Check Settings > Secrets for a billing-enabled Gemini API key.',
        );
        return;
      }

      const ok = mountSanitizedSvg(data.svg, { recordOriginal: true, clearHistory: true });
      if (!ok) {
        setGenError('The returned SVG could not be parsed cleanly after sanitization.');
        return;
      }
      setSource('ai');
      setActiveDraftId(undefined);
      setPreviewDataUrl(data.previewDataUrl ?? null);
      setViewMode('svg');
      showToast(
        lang === 'ta'
          ? 'திருத்தக்கூடிய அடுக்கு SVG உருவாக்கப்பட்டது.'
          : 'Layered SVG generated and ready to edit.',
        'success',
      );
    } catch {
      setGenError('Network error while contacting the SVG generation endpoint.');
    } finally {
      setGenerating(false);
    }
  }

  function handleUploadSvg(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.svg') && file.type !== 'image/svg+xml') {
      showToast('Please select a valid .svg file.', 'error');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('SVG file must be 1.5 MB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const ok = mountSanitizedSvg(content, { recordOriginal: true, clearHistory: true });
      if (!ok) {
        showToast('Could not load that SVG after safety sanitization.', 'error');
        return;
      }
      setGenError(null);
      setPreviewDataUrl(null);
      setViewMode('svg');
      setSource('upload');
      setActiveDraftId(undefined);
      setTitle(file.name.replace(/\.svg$/i, '').slice(0, LIMITS.posterTitleMax));
    };
    reader.readAsText(file);
  }

  function toggleLayerVisibility(layerUid: string) {
    const svg = getMountedSvg();
    if (!svg) return;
    const el = svg.querySelector(`:scope > g[data-sf-layer="${CSS.escape(layerUid)}"]`) as SVGElement | null;
    if (!el) return;
    pushHistory();
    const hidden = el.getAttribute('display') === 'none' || el.style.display === 'none';
    if (hidden) {
      el.removeAttribute('display');
      el.style.removeProperty('display');
    } else {
      el.setAttribute('display', 'none');
    }
    syncFromDom();
  }

  function moveLayer(layerUid: string, direction: 'up' | 'down') {
    const svg = getMountedSvg();
    if (!svg) return;
    const groups = Array.from(svg.children).filter((c) => c.tagName.toLowerCase() === 'g');
    const idx = groups.findIndex((g) => g.getAttribute('data-sf-layer') === layerUid);
    if (idx === -1) return;
    const el = groups[idx];

    // Visual "up" = higher z-order = later in DOM
    if (direction === 'up' && idx < groups.length - 1) {
      pushHistory();
      const nextGroup = groups[idx + 1];
      svg.insertBefore(el, nextGroup.nextSibling);
      syncFromDom(layerUid);
    } else if (direction === 'down' && idx > 0) {
      pushHistory();
      const prevGroup = groups[idx - 1];
      svg.insertBefore(el, prevGroup);
      syncFromDom(layerUid);
    }
  }

  function updateTextValue(textUid: string, nextValue: string) {
    const svg = getMountedSvg();
    if (!svg) return;
    const el = svg.querySelector(`text[data-sf-text="${CSS.escape(textUid)}"]`);
    if (!el) return;
    const tspans = el.querySelectorAll('tspan');
    if (tspans.length === 1) {
      tspans[0].textContent = nextValue;
    } else {
      el.textContent = nextValue;
    }
    setTextItems((prev) => prev.map((t) => (t.uid === textUid ? { ...t, value: nextValue } : t)));
  }

  function updateTextStyle(textUid: string, patch: { fontSize?: number; fill?: string }) {
    const svg = getMountedSvg();
    if (!svg) return;
    const el = svg.querySelector(`text[data-sf-text="${CSS.escape(textUid)}"]`) as SVGElement | null;
    if (!el) return;
    if (patch.fontSize !== undefined) {
      el.setAttribute('font-size', String(patch.fontSize));
      el.style.removeProperty('font-size');
    }
    if (patch.fill !== undefined) {
      el.setAttribute('fill', patch.fill);
      el.style.removeProperty('fill');
    }
    syncFromDom();
  }

  function replaceColor(oldHex: string, newHex: string) {
    const svg = getMountedSvg();
    if (!svg) return;
    const target = oldHex.toUpperCase();
    const replacement = newHex.toUpperCase();
    if (target === replacement) return;

    const scopeEl: Element =
      (selectedLayerUid
        ? svg.querySelector(`:scope > g[data-sf-layer="${CSS.escape(selectedLayerUid)}"]`)
        : null) ?? svg;

    const els = Array.from(
      scopeEl.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line, text'),
    );
    for (const el of els) {
      const svgEl = el as SVGElement;
      if (normalizeHex(el.getAttribute('fill')) === target) {
        el.setAttribute('fill', replacement);
      }
      if (normalizeHex(el.getAttribute('stroke')) === target) {
        el.setAttribute('stroke', replacement);
      }
      if (normalizeHex(svgEl.style.fill) === target) {
        svgEl.style.fill = replacement;
      }
      if (normalizeHex(svgEl.style.stroke) === target) {
        svgEl.style.stroke = replacement;
      }
    }
    syncFromDom();
  }

  function applyCivicPalette(paletteIndex: number) {
    const prev = CIVIC_PALETTES[activePaletteIdx];
    const next = CIVIC_PALETTES[paletteIndex];
    if (!next || !prev) return;
    pushHistory();
    const svg = getMountedSvg();
    if (!svg) return;
    const pairs: [string, string][] = [
      [prev.primary, next.primary],
      [prev.secondary, next.secondary],
      [prev.accent, next.accent],
      [prev.tint, next.tint],
      [prev.border, next.border],
      [prev.ink, next.ink],
    ];
    const els = Array.from(svg.querySelectorAll('path, rect, circle, ellipse, polygon, line, text'));
    for (const el of els) {
      const svgEl = el as SVGElement;
      for (const [from, to] of pairs) {
        if (normalizeHex(el.getAttribute('fill')) === from) el.setAttribute('fill', to);
        if (normalizeHex(el.getAttribute('stroke')) === from) el.setAttribute('stroke', to);
        if (normalizeHex(svgEl.style.fill) === from) svgEl.style.fill = to;
        if (normalizeHex(svgEl.style.stroke) === from) svgEl.style.stroke = to;
      }
    }
    setActivePaletteIdx(paletteIndex);
    syncFromDom();
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    const target = e.target as Element | null;
    if (!target) return;
    const textEl = target.closest('text[data-sf-text]');
    const layerEl = target.closest('svg > g[data-sf-layer]');
    const nextLayerUid = layerEl ? layerEl.getAttribute('data-sf-layer') : null;
    syncFromDom(nextLayerUid);
    if (textEl) {
      setSelectedTextUid(textEl.getAttribute('data-sf-text'));
      setInspectorTab('text');
    } else {
      setSelectedTextUid(null);
    }
  }

  function handleUndo() {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    mountSanitizedSvg(previous);
  }

  function handleResetSvg() {
    if (!originalSvg) return;
    pushHistory();
    mountSanitizedSvg(originalSvg);
    setActivePaletteIdx(originalPaletteRef.current);
  }

  function handleExportSvg() {
    const svg = getMountedSvg();
    if (!svg) return;
    const serialized = serializeSvgElement(svg, true);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (title || 'scheme-poster')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'scheme-poster';
    link.href = url;
    link.download = `${safeName}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleExportPng() {
    const svg = getMountedSvg();
    if (!svg || exportingPng) return;
    setExportingPng(true);
    let svgUrl: string | null = null;
    try {
      const vb = svg.viewBox?.baseVal;
      const fallback = getDimensionsForRatio(aspectRatio);
      const baseW = vb && vb.width > 0 ? vb.width : fallback.width;
      const baseH = vb && vb.height > 0 ? vb.height : fallback.height;

      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(baseW));
      clone.setAttribute('height', String(baseH));
      const serialized = serializeSvgElement(clone, true);
      const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
      svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.decoding = 'async';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('SVG image decode failed'));
        img.src = svgUrl!;
      });

      const scale = Math.min(2, 2560 / Math.max(baseW, baseH));
      const outW = Math.max(1, Math.round(baseW * scale));
      const outH = Math.max(1, Math.round(baseH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!pngBlob) throw new Error('PNG export failed');

      const pngUrl = URL.createObjectURL(pngBlob);
      const safeName =
        (title || 'scheme-poster')
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'scheme-poster';
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${safeName}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(pngUrl);
    } catch {
      showToast(
        lang === 'ta'
          ? 'PNG ஏற்றுமதி தோல்வியடைந்தது. அதற்கு பதிலாக .svg ஆகப் பதிவிறக்கவும்.'
          : 'Could not render PNG for this artwork. Please use Export .svg instead.',
        'error',
      );
    } finally {
      if (svgUrl) URL.revokeObjectURL(svgUrl);
      setExportingPng(false);
    }
  }

  async function handleSaveDraft() {
    if (!user || !user.emailVerified) {
      showToast(
        lang === 'ta'
          ? 'சுவரொட்டியைச் சேமிக்க Google கணக்கில் உள்நுழையவும்.'
          : 'Sign in with Google to save poster drafts.',
        'info',
      );
      return;
    }
    const svg = getMountedSvg();
    if (!svg) return;
    const serialized = sanitizeSvg(serializeSvgElement(svg));
    if (serialized.length > LIMITS.svgMaxChars) {
      showToast(
        `This SVG is ${Math.round(serialized.length / 1024)} KB, above the 350 KB cloud limit. Use Export .svg instead.`,
        'error',
      );
      return;
    }
    setSavingDraft(true);
    try {
      const id = await savePosterDraft(
        user.uid,
        {
          title: title.trim() || 'Scheme poster',
          schemeId: selectedSchemeSlug,
          aspectRatio,
          source,
          prompt,
          svgContent: serialized,
        },
        activeDraftId,
      );
      setActiveDraftId(id);
      showToast(
        lang === 'ta' ? 'சுவரொட்டி வரைவு சேமிக்கப்பட்டது.' : 'Poster draft saved to your account.',
        'success',
      );
      await loadDrafts();
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setSavingDraft(false);
    }
  }

  function handleOpenDraft(draft: PosterDraft) {
    setTitle(draft.title);
    setSelectedSchemeSlug(draft.schemeId);
    setAspectRatio(draft.aspectRatio);
    setSource(draft.source);
    setPrompt(draft.prompt);
    setActiveDraftId(draft.id);
    setPreviewDataUrl(null);
    setViewMode('svg');
    setGenError(null);
    mountSanitizedSvg(draft.svgContent, { recordOriginal: true, clearHistory: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeleteDraft(draftId: string) {
    if (!user) return;
    try {
      await deletePosterDraft(user.uid, draftId);
      setDrafts((prev) => prev.filter((d) => d.id !== draftId));
      if (activeDraftId === draftId) setActiveDraftId(undefined);
      showToast(lang === 'ta' ? 'வரைவு நீக்கப்பட்டது.' : 'Draft deleted.', 'info');
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ta'
              ? 'விழிப்புணர்வு சுவரொட்டி உருவாக்கி · அடுக்கு SVG திருத்தி'
              : 'Awareness Poster Studio · Editable Layered SVG'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {lang === 'ta'
              ? 'திருத்தக்கூடிய திட்ட சுவரொட்டிகளை உருவாக்கவும்'
              : 'Create editable scheme awareness posters'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'ta'
              ? 'Nano Banana 3 மூலம் அடுக்கு SVG உருவாக்கவும் அல்லது திட்ட வார்ப்புருவில் தொடங்கி உரை, அடுக்குகள் மற்றும் நிறங்களை உடனுக்குடன் மாற்றி .svg ஆகப் பதிவிறக்கவும்.'
              : 'Generate layered SVG graphics with Nano Banana 3, start from a scheme notice template, or import an .svg to reorder layers, edit text live, restyle colors, and export.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="text"
            aria-label="Poster title"
            value={title}
            onChange={(e) => setTitle(e.target.value.slice(0, LIMITS.posterTitleMax))}
            placeholder={lang === 'ta' ? 'சுவரொட்டித் தலைப்பு' : 'Poster title'}
            className="w-52 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          />
          <button
            type="button"
            disabled={!hasSvg || savingDraft}
            onClick={() => void handleSaveDraft()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{savingDraft ? 'Saving...' : lang === 'ta' ? 'சேமி' : 'Save draft'}</span>
          </button>
          <button
            type="button"
            disabled={!hasSvg || exportingPng}
            onClick={() => void handleExportPng()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            {exportingPng ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageDown className="w-4 h-4" />}
            <span>{exportingPng ? (lang === 'ta' ? 'ஏற்றுகிறது...' : 'Exporting...') : (lang === 'ta' ? 'பதிவிறக்கு .png' : 'Export .png')}</span>
          </button>
          <button
            type="button"
            disabled={!hasSvg}
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'ta' ? 'பதிவிறக்கு .svg' : 'Export .svg'}</span>
          </button>
        </div>
      </section>

      {/* 3-Column Studio Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Generator & Layers */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ta' ? 'மூலம் மற்றும் உருவாக்கம்' : 'Source & generator'}
            </h2>

            <div>
              <label
                htmlFor="studio-scheme"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'ta' ? 'திட்டத்தைத் தேர்ந்தெடு' : 'Scheme'}
              </label>
              <select
                id="studio-scheme"
                value={selectedSchemeSlug}
                onChange={(e) => handleSchemeChange(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="">{lang === 'ta' ? 'பொது முகாம்' : 'General awareness'}</option>
                {schemes.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {lang === 'ta' ? s.nameTa : s.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'ta' ? 'அளவு விகிதம்' : 'Aspect ratio'}
              </span>
              <div className="grid grid-cols-5 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {ALL_ASPECT_RATIOS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`py-1 text-[11px] font-medium rounded transition-colors tabular-nums ${
                      aspectRatio === r
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="studio-lang"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'ta' ? 'சுவரொட்டி மொழி' : 'Poster language'}
              </label>
              <select
                id="studio-lang"
                value={posterLang}
                onChange={(e) => setPosterLang(e.target.value as 'en' | 'ta' | 'bilingual')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="bilingual">Bilingual (EN + TA)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="studio-prompt"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'ta' ? 'AI விளக்கம் (Nano Banana 3)' : 'AI prompt (Nano Banana 3)'}
              </label>
              <textarea
                id="studio-prompt"
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value.slice(0, LIMITS.promptMax))}
                className="w-full px-3 py-2 text-xs leading-relaxed rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white resize-y"
              />
            </div>

            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerateAi()}
              className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors"
            >
              {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {generating
                  ? lang === 'ta'
                    ? 'அடுக்கு SVG உருவாக்குகிறது...'
                    : 'Generating layered SVG...'
                  : lang === 'ta'
                    ? 'Nano Banana 3 மூலம் உருவாக்கு'
                    : 'Generate layered SVG'}
              </span>
            </button>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {lang === 'ta'
                ? 'Nano Banana 3-க்கு Settings > Secrets-இல் கட்டண Gemini API விசை தேவை.'
                : 'AI generation requires a billing-enabled Gemini API key in Settings > Secrets.'}
            </p>

            {genError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 leading-relaxed"
              >
                {genError}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                {lang === 'ta' ? 'தயார் வடிவமைப்புகள் (AI இல்லாமல்)' : 'Ready-made poster designs'}
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {POSTER_TEMPLATES.map((tpl) => {
                  const active = source === 'template' && templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleLoadTemplate(tpl.id)}
                      className={`w-full p-2 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                        active
                          ? 'border-teal-700 dark:border-teal-400 bg-teal-50/60 dark:bg-teal-950/35'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <TemplateMiniPreview templateId={tpl.id} />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {lang === 'ta' ? tpl.nameTa : tpl.nameEn}
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {lang === 'ta' ? tpl.descTa : tpl.descEn}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {lang === 'ta' ? 'நிறத் தீம்' : 'Quick color palette'}
                </p>
                <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Civic color palettes">
                  {CIVIC_PALETTES.map((pal, idx) => {
                    const isActive = source === 'template' && activePaletteIdx === idx;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        title={pal.name}
                        aria-label={pal.name}
                        aria-pressed={isActive}
                        onClick={() =>
                          source === 'template'
                            ? applyCivicPalette(idx)
                            : handleLoadTemplate(templateId, idx)
                        }
                        className={`h-7 rounded-md border transition-transform hover:scale-[1.04] ${pal.swatchClass} ${
                          isActive
                            ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 border-transparent'
                            : 'border-slate-300/60 dark:border-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-col gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleLoadTemplate()}
                  className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>{lang === 'ta' ? 'தேர்ந்தெடுத்த திட்டத்தை ஏற்று' : 'Apply scheme to design'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'ta' ? '.svg கோப்பை இறக்குமதி செய்' : 'Import .svg file'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".svg,image/svg+xml"
                  onChange={handleUploadSvg}
                  className="sr-only"
                />
              </div>
            </div>
          </div>

          {/* Layers Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ta' ? 'அடுக்குகள் (<g>)' : 'Layers (<g>)'}
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {layers.length}
              </span>
            </div>

            {selectedLayerUid && (
              <button
                type="button"
                onClick={() => syncFromDom(null)}
                className="text-xs text-teal-700 dark:text-teal-400 hover:underline"
              >
                {lang === 'ta' ? 'அனைத்து அடுக்குகளையும் காட்டு' : 'Show all layers in inspector'}
              </button>
            )}

            {layers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ta' ? 'அடுக்குகள் எதுவும் இல்லை.' : 'No SVG layers loaded.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 -mx-2">
                {layers.map((layer, visualIdx) => {
                  const isSelected = selectedLayerUid === layer.uid;
                  return (
                    <li
                      key={layer.uid}
                      className={`px-2 py-2 flex items-center justify-between gap-1.5 rounded-lg transition-colors ${
                        isSelected ? 'bg-teal-50 dark:bg-teal-950/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => syncFromDom(isSelected ? null : layer.uid)}
                        className={`flex-1 min-w-0 text-left text-xs font-medium truncate ${
                          !layer.visible
                            ? 'text-slate-400 line-through'
                            : isSelected
                              ? 'text-teal-900 dark:text-teal-200'
                              : 'text-slate-800 dark:text-slate-200'
                        }`}
                        title={layer.label}
                      >
                        {layer.label}
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={visualIdx === 0}
                          onClick={() => moveLayer(layer.uid, 'up')}
                          aria-label={`Move ${layer.label} forward`}
                          className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={visualIdx === layers.length - 1}
                          onClick={() => moveLayer(layer.uid, 'down')}
                          aria-label={`Move ${layer.label} backward`}
                          className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleLayerVisibility(layer.uid)}
                          aria-label={layer.visible ? `Hide ${layer.label}` : `Show ${layer.label}`}
                          className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        >
                          {layer.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Center: Live SVG Stage */}
        <section className="lg:col-span-6 space-y-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {/* Toolbar */}
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>{lang === 'ta' ? 'செயல்தவிர்' : 'Undo'}</span>
                </button>
                <button
                  type="button"
                  disabled={!originalSvg}
                  onClick={handleResetSvg}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'ta' ? 'மீட்டமை' : 'Reset'}</span>
                </button>
                {previewDataUrl && (
                  <div className="inline-flex p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 ml-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('svg')}
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        viewMode === 'svg'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        viewMode === 'preview'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      PNG Preview
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1">
                {[75, 100, 125].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setZoom(pct)}
                    className={`px-2 py-1 rounded text-xs font-medium tabular-nums ${
                      zoom === pct
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas viewport */}
            <div className="svg-checkerboard p-5 sm:p-8 min-h-[540px] max-h-[760px] overflow-auto flex items-start justify-center">
              {viewMode === 'preview' && previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt="Generated PNG preview"
                  referrerPolicy="no-referrer"
                  className={`max-w-full max-h-[680px] rounded shadow-md bg-white my-auto transition-transform origin-top ${
                    zoom === 75 ? 'w-3/4' : zoom === 125 ? 'w-full scale-125' : 'w-full'
                  }`}
                />
              ) : null}
              <div
                ref={stageRef}
                onClick={handleCanvasClick}
                className={`svg-stage mx-auto my-auto max-w-[640px] transition-transform origin-top shadow-md bg-white ${
                  zoom === 75 ? 'w-3/4' : zoom === 125 ? 'w-full scale-125' : 'w-full'
                } ${viewMode === 'preview' && previewDataUrl ? 'hidden' : 'block'}`}
              />
            </div>

            <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {lang === 'ta'
                  ? 'தேர்ந்தெடுக்க எந்த உரை அல்லது அடுக்கையும் கிளிக் செய்யவும்.'
                  : 'Click any text or layer on the canvas to inspect it.'}
              </span>
              <span className="capitalize">
                {source === 'ai' ? 'Nano Banana 3 SVG' : source === 'upload' ? 'Imported SVG' : 'Scheme template'}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Live Text & Color Inspector */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ta' ? 'ஆய்வாளர்' : 'Inspector'}
            </h2>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setInspectorTab('text')}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  inspectorTab === 'text'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lang === 'ta' ? 'உரை' : 'Text'} ({textItems.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('colors')}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  inspectorTab === 'colors'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lang === 'ta' ? 'நிறம்' : 'Colors'}
              </button>
            </div>
          </div>

          {inspectorTab === 'text' ? (
            textItems.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {lang === 'ta'
                  ? 'தேர்ந்தெடுத்த அடுக்கில் <text> கூறுகள் இல்லை.'
                  : 'No <text> elements found in the active scope.'}
              </p>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {textItems.map((item) => {
                  const focused = selectedTextUid === item.uid;
                  return (
                    <div
                      key={item.uid}
                      className={`pb-3 border-b border-slate-100 dark:border-slate-800 space-y-2 ${
                        focused ? 'bg-teal-50/60 dark:bg-teal-950/30 -mx-2 px-2 py-2 rounded-lg' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">{item.layerLabel}</span>
                        <span className="font-mono tabular-nums">{item.fontSize}px</span>
                      </div>
                      <input
                        type="text"
                        value={item.value}
                        onFocus={() => {
                          setSelectedTextUid(item.uid);
                          pushHistory();
                        }}
                        onChange={(e) => updateTextValue(item.uid, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={`Text color for ${item.value || 'text'}`}
                          value={item.fill}
                          onChange={(e) => updateTextStyle(item.uid, { fill: e.target.value })}
                          className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 bg-transparent p-0.5"
                        />
                        <input
                          type="number"
                          min={8}
                          max={160}
                          aria-label="Font size in pixels"
                          value={item.fontSize}
                          onChange={(e) => {
                            const val = Math.max(8, Math.min(160, Number(e.target.value) || 14));
                            updateTextStyle(item.uid, { fontSize: val });
                          }}
                          className="w-16 px-2 py-1 text-xs font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-5">
              {/* Quick civic palette swaps for templates */}
              {source === 'template' && (
                <div className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'ta' ? 'விரைவு வண்ணத் தொகுப்புகள்' : 'Quick civic themes'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CIVIC_PALETTES.map((pal, idx) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() => applyCivicPalette(idx)}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                          activePaletteIdx === idx
                            ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-sm shrink-0 border border-black/10 ${pal.swatchClass}`}
                        />
                        <span className="truncate">{pal.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'ta' ? 'கண்டறியப்பட்ட நிறங்கள் (fill / stroke)' : 'Detected colors (fill / stroke)'}
                </p>
                {colors.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No inline hex/RGB colors found in this layer.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {colors.map((entry) => (
                      <li key={entry.hex} className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2.5 text-xs cursor-pointer flex-1">
                          <input
                            type="color"
                            value={entry.hex}
                            onFocus={pushHistory}
                            onChange={(e) => replaceColor(entry.hex, e.target.value)}
                            className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 shrink-0"
                          />
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {entry.hex}
                          </span>
                        </label>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          ×{entry.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Saved Drafts section */}
      <section className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'ta' ? 'உங்கள் சேமித்த சுவரொட்டிகள்' : 'Saved poster drafts'}
          </h2>
          {user && (
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {drafts.length}
            </span>
          )}
        </div>

        {!user ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {lang === 'ta'
                ? 'உங்கள் திருத்தக்கூடிய SVG வரைவுகளை Firestore-இல் சேமிக்க Google கணக்கில் உள்நுழையவும்.'
                : 'Sign in with Google to save and reopen editable SVG poster drafts across devices.'}
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              {lang === 'ta' ? 'Google உள்நுழை' : 'Sign in with Google'}
            </button>
          </div>
        ) : draftsLoading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading drafts...</p>
        ) : drafts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'ta'
              ? 'இன்னும் வரைவுகள் இல்லை. மேலே உள்ள "சேமி" பொத்தானை அழுத்தவும்.'
              : 'No saved drafts yet. Click Save draft above to store your current SVG.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {drafts.map((draft) => {
              const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                sanitizeSvg(draft.svgContent),
              )}`;
              return (
                <div
                  key={draft.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenDraft(draft)}
                    className="aspect-[4/3] bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center overflow-hidden"
                  >
                    <img
                      src={encoded}
                      alt={draft.title}
                      className="max-w-full max-h-full object-contain"
                    />
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {draft.aspectRatio}
                        <span aria-hidden="true"> · </span>
                        {draft.source === 'ai' ? 'AI SVG' : draft.source}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                        {draft.title}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-xs font-medium pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenDraft(draft)}
                        className="text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        {lang === 'ta' ? 'திற' : 'Open'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDraft(draft.id)}
                        aria-label={`Delete ${draft.title}`}
                        className="text-rose-700 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'நீக்கு' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
