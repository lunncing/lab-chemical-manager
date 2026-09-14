export type ClipboardOutcome = 'clipboard' | 'fallback' | 'failed';

export interface ClipboardDeps {
  clipboard?: { writeText(text: string): Promise<void> } | undefined;
  document?: Document | undefined;
}

export async function copyText(text: string, deps: ClipboardDeps = {
  clipboard: globalThis.navigator?.clipboard, document: globalThis.document,
}): Promise<ClipboardOutcome> {
  try {
    if (deps.clipboard?.writeText) {
      await deps.clipboard.writeText(text);
      return 'clipboard';
    }
  } catch { /* Permission rejection also uses the plain-HTTP fallback. */ }

  const document = 'document' in deps ? deps.document : globalThis.document;
  let textarea: HTMLTextAreaElement | undefined;
  let selection: Selection | null = null;
  const ranges: Range[] = [];
  let outcome: ClipboardOutcome = 'failed';
  try {
    if (!document?.body || typeof document.execCommand !== 'function') return 'failed';
    selection = document.getSelection();
    for (let index = 0; selection && index < selection.rangeCount; index++) ranges.push(selection.getRangeAt(index));
    textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    if (document.execCommand('copy') === true) outcome = 'fallback';
  } catch { outcome = 'failed'; }
  finally {
    try { textarea?.remove(); } catch { outcome = 'failed'; }
    try {
      if (selection) {
        selection.removeAllRanges();
        for (const range of ranges) selection.addRange(range);
      }
    } catch { outcome = 'failed'; }
  }
  return outcome;
}
