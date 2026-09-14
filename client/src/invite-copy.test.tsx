import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { copyText } from './clipboard.js';
import { GeneratedInviteNotice, inviteCopyMessage } from './invite-management.js';
import type { CreatedRegistrationInvite } from './types.js';

const code = `LSF-${'Ab_9'.repeat(8)}`;

function fakeDocument(result: boolean | Error = true) {
  const range = {} as Range;
  const selection = { rangeCount: 1, getRangeAt: vi.fn(() => range), removeAllRanges: vi.fn(), addRange: vi.fn() };
  const textarea = { value: '', style: {} as CSSStyleDeclaration, select: vi.fn(), remove: vi.fn() };
  const document = {
    getSelection: vi.fn(() => selection),
    createElement: vi.fn(() => textarea),
    body: { appendChild: vi.fn() },
    execCommand: vi.fn(() => { if (result instanceof Error) throw result; return result; }),
  };
  return { document: document as unknown as Document, fake: document, textarea, selection, range };
}

function expectRestored(dom: ReturnType<typeof fakeDocument>) {
  expect(dom.textarea.remove).toHaveBeenCalledOnce();
  expect(dom.selection.removeAllRanges).toHaveBeenCalledOnce();
  expect(dom.selection.addRange).toHaveBeenCalledExactlyOnceWith(dom.range);
}

describe('invite code clipboard', () => {
  it('writes the full code once through the clipboard API without using fallback', async () => {
    const writeText = vi.fn(async () => undefined);
    const dom = fakeDocument();
    expect(await copyText(code, { clipboard: { writeText }, document: dom.document })).toBe('clipboard');
    expect(writeText).toHaveBeenCalledExactlyOnceWith(code);
    expect(dom.fake.createElement).not.toHaveBeenCalled();
  });

  it('copies with an invisible selectable textarea when the API is absent on plain HTTP', async () => {
    const dom = fakeDocument();
    expect(await copyText(code, { clipboard: undefined, document: dom.document })).toBe('fallback');
    expect(dom.fake.createElement).toHaveBeenCalledExactlyOnceWith('textarea');
    expect(dom.textarea.value).toBe(code);
    expect(dom.textarea.style.position).toBe('fixed');
    expect(parseInt(dom.textarea.style.left)).toBeLessThan(0);
    expect(dom.textarea.style.opacity).toBe('0');
    expect(dom.textarea.style.display).not.toBe('none');
    expect(dom.textarea).not.toHaveProperty('disabled', true);
    expect(dom.fake.body.appendChild).toHaveBeenCalledExactlyOnceWith(dom.textarea);
    expect(dom.textarea.select).toHaveBeenCalledOnce();
    expect(dom.fake.execCommand).toHaveBeenCalledExactlyOnceWith('copy');
    expect(dom.textarea.select.mock.invocationCallOrder[0]).toBeLessThan(dom.fake.execCommand.mock.invocationCallOrder[0]!);
    expectRestored(dom);
  });

  it('falls back after clipboard permission rejection', async () => {
    const dom = fakeDocument();
    const writeText = vi.fn(async () => { throw new Error('NotAllowedError'); });
    expect(await copyText(code, { clipboard: { writeText }, document: dom.document })).toBe('fallback');
    expect(writeText).toHaveBeenCalledExactlyOnceWith(code);
    expect(dom.fake.execCommand).toHaveBeenCalledExactlyOnceWith('copy');
    expectRestored(dom);
  });

  it('fails when neither API nor document is available', async () => {
    expect(await copyText(code, { clipboard: undefined, document: undefined })).toBe('failed');
  });

  it('fails when execCommand is unavailable', async () => {
    const dom = fakeDocument();
    Reflect.deleteProperty(dom.fake, 'execCommand');
    expect(await copyText(code, { clipboard: undefined, document: dom.document })).toBe('failed');
  });

  it.each([false, new Error('copy denied')])('reports fallback failure and restores selection: %s', async (result) => {
    const dom = fakeDocument(result);
    expect(await copyText(code, { clipboard: undefined, document: dom.document })).toBe('failed');
    expectRestored(dom);
  });

  it('cleans up when selection throws', async () => {
    const dom = fakeDocument();
    dom.textarea.select.mockImplementation(() => { throw new Error('selection failed'); });
    expect(await copyText(code, { clipboard: undefined, document: dom.document })).toBe('failed');
    expect(dom.fake.execCommand).not.toHaveBeenCalled();
    expectRestored(dom);
  });

  it('maps both successes and the manual-selection failure precisely', () => {
    expect(inviteCopyMessage('clipboard')).toBe('邀请码已复制');
    expect(inviteCopyMessage('fallback')).toBe('邀请码已复制');
    expect(inviteCopyMessage('failed')).toBe('复制失败，请手动选择邀请码复制');
  });

  it('makes the generated code and copy button invoke the same handler, preserving the notice', () => {
    const invite: CreatedRegistrationInvite = { id: 1, code, codeHint: 'LSF-Ab_9…Ab_9', createdAt: '2026-09-14T08:00:00.000Z', expiresAt: '2026-09-21T08:00:00.000Z', version: 1 };
    const onCopy = vi.fn();
    const element = GeneratedInviteNotice({ invite, onCopy });
    const html = renderToStaticMarkup(element);
    expect(html).toMatch(/<code[^>]*title="点击复制邀请码"[^>]*role="button"/);
    for (const text of ['aria-live="polite"', '只显示本次，请立即复制', '过期时间', '>复制邀请码</button>', code]) expect(html).toContain(text);
    const children = element.props.children as ReactElement<{ onClick?: () => void }>[];
    const codeElement = children.find(child => child.type === 'code')!;
    const button = children.find(child => child.type === 'button')!;
    expect(codeElement.props.onClick).toBe(onCopy);
    expect(button.props.onClick).toBe(onCopy);
    codeElement.props.onClick!(); button.props.onClick!();
    expect(onCopy).toHaveBeenCalledTimes(2);
  });
});
