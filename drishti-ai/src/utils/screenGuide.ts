import type { AppScreen } from '../types/drishti';

export const SCREEN_NAMES: Record<AppScreen, string> = {
  landing: 'Home',
  setup: 'Accessibility Setup',
  dashboard: 'Main Dashboard',
  vision: 'AI Vision',
  read: 'Read Anything',
  ask: 'Ask My Surroundings',
  navigation: 'Smart Navigation',
  assistant: 'Voice Phone Assistant',
  indoor: 'Indoor Navigation',
  companion: 'Personal AI Companion',
  conversation: 'Conversation Assistant',
  translator: 'Live Language Translator',
  transport: 'Public Transport Assistant',
  appliance: 'Appliance Assistant',
  'find-object': 'Find My Object',
  clothing: 'Colour and Clothing Assistant',
  product: 'Product Identifier',
  currency: 'Currency Recognition',
  medicine: 'Medicine Reader',
};

export const SCREEN_OPENING_LINE: Record<AppScreen, string> = {
  landing: 'Opening Home.',
  setup: 'Opening Accessibility Setup.',
  dashboard: 'Opening Main Dashboard.',
  vision: 'Opening AI Vision.',
  read: 'Opening Read Anything.',
  ask: 'Opening Ask My Surroundings.',
  navigation: 'Opening Smart Navigation.',
  assistant: 'Opening Voice Phone Assistant.',
  indoor: 'Opening Indoor Navigation.',
  companion: 'Opening Personal AI Companion.',
  conversation: 'Opening Conversation Assistant.',
  translator: 'Opening Live Language Translator.',
  transport: 'Opening Public Transport Assistant.',
  appliance: 'Opening Appliance Assistant.',
  'find-object': 'Opening Find My Object.',
  clothing: 'Opening Colour and Clothing Assistant.',
  product: 'Opening Product Identifier.',
  currency: 'Opening Currency Recognition.',
  medicine: 'Opening Medicine Reader.',
};

export const SCREEN_ARRIVAL_GUIDE: Record<AppScreen, string> = {
  landing:
    'You are on the DRISHTI AI Home page. You can select Start Exploring to set up your audio preferences, or try Demo Mode right away.',
  setup:
    'You are on Accessibility Setup. Choose your text size, high contrast mode, Touch-to-Explain guidance, and speech speed, then continue to the dashboard.',
  dashboard:
    'You are on the Main Dashboard. Core tools and eleven everyday assistants are available. Say What can I do here, or name any feature to open it.',
  vision:
    'You are now on AI Vision. You can capture an image, upload a photo, run Live Auto-Scan, choose a sample scene, or describe your surroundings.',
  read:
    'You are now on Read Anything. You can capture printed text with your camera, upload a document image, or load the sample medicine card to hear it read aloud.',
  ask:
    'You are now on Ask My Surroundings. You can ask follow-up questions by voice or text about your captured camera scene.',
  navigation:
    'You are now on Smart Navigation. Use your GPS location, tap nearby hospital, pharmacy, bus stop, or cafe, or play the sample walking walkthrough.',
  assistant:
    'You are now on Voice Phone Assistant. You can manage your trusted emergency contact, share location, hear sample notifications, check the time, or run the guided demo tour.',
  indoor:
    'You are now on Indoor Navigation. Pick your starting area and destination such as reception, lifts, or restrooms to hear step-by-step indoor directions, or scan an indoor sign.',
  companion:
    'You are now on Personal AI Companion. Review, update, approve, or clear your saved name, voice speed, language, description style, and personal assistance notes.',
  conversation:
    'You are now on Conversation Assistant. Confirm participant consent first, then capture live speech to transcribe, tag speakers, read aloud, and generate suggested replies.',
  translator:
    'You are now on Live Language Translator. Translate spoken conversations or visible camera text between Telugu, Hindi, English, and more languages.',
  transport:
    'You are now on Public Transport Assistant. Point your camera at bus numbers, destination boards, or platform signs to hear recognized route details.',
  appliance:
    'You are now on Appliance Assistant. Capture a household appliance panel to hear visible buttons, dials, controls, and safety warning labels explained.',
  'find-object':
    'You are now on Find My Object. Enter or speak an item like keys or glasses, then capture an image to hear whether it is visible and where to reach.',
  clothing:
    'You are now on Colour and Clothing Assistant. Capture one outfit to identify colours and patterns, or add a second photo to compare matching clothes.',
  product:
    'You are now on Product Identifier. Scan packaging or barcodes to hear product names, ingredients, allergens, and visible expiry dates.',
  currency:
    'You are now on Currency Recognition. Capture Indian Rupee banknotes to hear detected denominations, counts, and any uncertainty warnings.',
  medicine:
    'You are now on Medicine Reader. Scan packaging to read printed names, dosage directions, and expiry dates. Always verify medical information with the original label or a pharmacist.',
};

function cleanLabel(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim();
}

export function getElementAccessibleName(el: HTMLElement): string {
  const ariaLabel = cleanLabel(el.getAttribute('aria-label'));
  if (ariaLabel) return ariaLabel;

  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const labelText = labelledBy
      .split(/\s+/)
      .map((id) => cleanLabel(document.getElementById(id)?.textContent))
      .filter(Boolean)
      .join(' ');
    if (labelText) return labelText;
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
    if (el.id) {
      const explicitLabel = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      const text = cleanLabel(explicitLabel?.textContent);
      if (text) return text;
    }
    const placeholder = cleanLabel(el.getAttribute('placeholder'));
    if (placeholder) return placeholder;
  }

  const titleAttr = cleanLabel(el.getAttribute('title'));
  if (titleAttr) return titleAttr;

  const visible = cleanLabel(el.textContent);
  if (visible) {
    return visible.length > 90 ? `${visible.slice(0, 90).trim()}…` : visible;
  }

  return '';
}

function getElementActionHint(el: HTMLElement, doubleTapActive: boolean): string {
  const role = el.getAttribute('role');
  const tag = el.tagName.toLowerCase();

  if (role === 'switch') {
    const checked = el.getAttribute('aria-checked') === 'true';
    const base = `Currently ${checked ? 'on' : 'off'}.`;
    return doubleTapActive ? `${base} Double-tap to toggle.` : `${base} Press to toggle.`;
  }
  if (role === 'radio') {
    const checked = el.getAttribute('aria-checked') === 'true';
    const base = checked ? 'Selected.' : 'Not selected.';
    return doubleTapActive ? `${base} Double-tap to select.` : `${base}`;
  }
  if (tag === 'input' || tag === 'textarea') {
    const inputEl = el as HTMLInputElement;
    if (inputEl.type === 'range') {
      return 'Slider. Use left or right arrow keys to adjust.';
    }
    return 'Text input. Type your entry here.';
  }
  if (tag === 'select') {
    return 'Dropdown menu. Choose an option from the list.';
  }
  if (tag === 'a') {
    return doubleTapActive ? 'Link. Double-tap to open.' : 'Link.';
  }
  return doubleTapActive ? 'Double-tap to open.' : '';
}

export function buildElementExplanation(el: HTMLElement, doubleTapActive: boolean): string | null {
  if (el.closest('.sr-only') || el.getAttribute('aria-hidden') === 'true') {
    return null;
  }

  const customExplain = cleanLabel(el.getAttribute('data-explain'));
  const customName = cleanLabel(el.getAttribute('data-explain-name'));
  const name = customName || getElementAccessibleName(el);
  if (!name && !customExplain) return null;

  const actionHint = getElementActionHint(el, doubleTapActive);
  const parts: string[] = [];

  if (name) {
    parts.push(`You are on ${name}.`);
  }
  if (customExplain) {
    parts.push(customExplain.endsWith('.') ? customExplain : `${customExplain}.`);
  }
  if (actionHint) {
    parts.push(actionHint);
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function isInteractiveElement(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const match = node.closest(
    'button, a[href], input, select, textarea, [role="button"], [role="switch"], [role="radio"], [role="option"]'
  );
  if (!(match instanceof HTMLElement)) return null;
  if (match.hasAttribute('disabled') || match.getAttribute('aria-disabled') === 'true') {
    return null;
  }
  return match;
}

/**
 * Generates a spoken overview of what is currently visible on screen,
 * scanning actual rendered controls in <main> and current app state.
 */
export function describeCurrentScreen(
  screen: AppScreen,
  context: {
    demoMode: boolean;
    hasCapturedScene: boolean;
    capturedLabel?: string;
    highContrast: boolean;
    touchToExplain: boolean;
    exploreByTouch: boolean;
  }
): string {
  const base = SCREEN_ARRIVAL_GUIDE[screen];
  const main = document.getElementById('main-content');
  const controlNames: string[] = [];

  if (main) {
    const nodes = main.querySelectorAll<HTMLElement>(
      'button, a[href], input[type="text"], input[type="range"], select, [role="switch"]'
    );
    const seen = new Set<string>();
    nodes.forEach((el) => {
      if (controlNames.length >= 8) return;
      if (el.offsetParent === null || el.closest('.sr-only') || el.getAttribute('aria-hidden') === 'true') {
        return;
      }
      const label = cleanLabel(el.getAttribute('data-explain-name')) || getElementAccessibleName(el);
      if (!label || label.length > 48) return;
      const key = label.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      controlNames.push(label);
    });
  }

  const stateNotes: string[] = [];
  if (context.demoMode) stateNotes.push('Demo Mode is currently on.');
  if (context.hasCapturedScene && context.capturedLabel) {
    stateNotes.push(`Active scene loaded: ${context.capturedLabel}.`);
  }
  if (context.highContrast) stateNotes.push('High-contrast mode is on.');
  if (context.exploreByTouch) {
    stateNotes.push('Explore by Touch double-tap mode is on.');
  }

  const listSentence =
    controlNames.length > 0
      ? `Available controls on this page include: ${controlNames.join(', ')}.`
      : '';

  return [base, ...stateNotes, listSentence, 'You can also say Go back, or ask me to open any feature.']
    .filter(Boolean)
    .join(' ');
}
