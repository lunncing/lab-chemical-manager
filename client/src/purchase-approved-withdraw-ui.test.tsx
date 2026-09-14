import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { canWithdrawApprovedPurchase, PurchaseTable, purchaseTableCapabilities } from './purchase-tasks-ui.js';
import { PurchaseActionDialog, purchaseActionValueError, submitPurchaseAction, withdrawReasonRequired } from './purchase-action-dialog.js';
import type { Purchase, Role } from './types.js';
const purchase: Purchase = { id: 17, chemicalName: '乙腈', specification: '1瓶', purpose: '测试', hazardous: false, requestType: 'normal', applicant: { id: 4, username: 'member-a', displayName: '成员甲' }, status: 'approved', approvalComment: null, version: 2, createdAt: '2026-09-14T08:00:00Z', updatedAt: '2026-09-14T08:00:00Z' };
const roles: Role[] = ['member', 'normal_admin', 'hazardous_buyer', 'super_admin'];
// Spec 2.1: independent capability sets verify both helper and rendered actions.
const buyers = { normal: ['normal_admin', 'super_admin'], hazardous: ['hazardous_buyer', 'super_admin'] };
const render = (mode: Parameters<typeof PurchaseTable>[0]['mode'], role: Role, currentUserId: number, item = purchase) => renderToStaticMarkup(<PurchaseTable purchases={[item]} mode={mode} role={role} currentUserId={currentUserId} empty="空" onAction={() => undefined} />);
const actions = (html: string) => [...html.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map(match => match[1]);
afterEach(() => vi.restoreAllMocks());
describe('approved withdrawal UI spec 2', () => {
  for (const role of roles) for (const hazardous of [false, true]) for (const own of [false, true]) {
    it([role, hazardous, own].join(':') + ' exact helper and rendering capabilities', () => {
      const item = { ...purchase, hazardous }; const userId = own ? 4 : 9;
      const allowed = own || buyers[hazardous ? 'hazardous' : 'normal'].includes(role);
      expect(canWithdrawApprovedPurchase(role, item, userId)).toBe(allowed);
      expect(actions(render('mine', role, userId, item))).toEqual(own ? ['撤销'] : []);
      expect(actions(render('procurement', role, userId, item))).toEqual(allowed ? ['已采购', '撤销'] : ['已采购']);
      for (const mode of ['all', 'catalog_normal', 'catalog_urgent', 'catalog_hazardous'] as const) {
        expect(purchaseTableCapabilities(mode)).toEqual([]); const html = render(mode, role, userId, item); expect(html).not.toContain('<th>操作</th>'); expect(actions(html)).toEqual([]);
      }
    });
  }
  it('only approved state gains withdrawal; legacy own actions remain edit/withdraw', () => {
    expect(purchaseTableCapabilities('procurement')).toEqual(['purchased', 'withdraw']);
    for (const status of ['pending_normal', 'pending_super', 'pending_hazardous', 'deferred', 'deferred_hazardous', 'purchased', 'rejected', 'withdrawn'] as const) {
      const item = { ...purchase, status };
      expect(canWithdrawApprovedPurchase('super_admin', item, 4)).toBe(false);
      expect(actions(render('procurement', 'super_admin', 4, item))).toEqual([]);
      const legacy = ['pending_normal', 'pending_super', 'pending_hazardous', 'deferred', 'deferred_hazardous'].includes(status);
      expect(actions(render('mine', 'member', 4, item))).toEqual(legacy ? ['修改', '撤销'] : []);
      expect(actions(render('mine', 'super_admin', 9, item))).toEqual([]);
    }
  });
  it('requires the exact reason field and description only for approved withdrawal', () => {
    const html = renderToStaticMarkup(<PurchaseActionDialog purchase={purchase} action="withdraw" onClose={() => undefined} onDone={() => undefined} />);
    expect(withdrawReasonRequired(purchase)).toBe(true);
    for (const value of ['', '  ']) expect(purchaseActionValueError('withdraw', value, purchase)).toBe('撤销原因不能为空');
    expect(purchaseActionValueError('withdraw', '理由', purchase)).toBe('');
    expect(html).toContain('撤销原因（必填）'); expect(html).toContain('maxLength="500"'); expect(html).toContain('rows="3"'); expect(html).toContain('required=""'); expect(html).toContain('autofocus=""');
    expect(html).toContain('该申请已通过审批，撤销后会退出采购流程并通知采购人与申请人；请填写撤销原因。');
    expect(html).toContain('撤销采购申请'); expect(html).toContain('确认撤销');
    const pending = { ...purchase, status: 'pending_normal' as const };
    expect(withdrawReasonRequired(pending)).toBe(false); expect(purchaseActionValueError('withdraw', '', pending)).toBe(''); expect(purchaseActionValueError('withdraw', '')).toBe('');
    const old = renderToStaticMarkup(<PurchaseActionDialog purchase={pending} action="withdraw" onClose={() => undefined} onDone={() => undefined} />);
    expect(old).not.toContain('<textarea'); expect(old).toContain('撤销后这条申请将不再进入审批或采购流程。');
  });
  it('validates before sending and trims reason; pending/purchased retain version-only bodies', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }));
    await expect(submitPurchaseAction(purchase, 'withdraw', ' ')).rejects.toThrow('撤销原因不能为空'); expect(fetchMock).not.toHaveBeenCalled();
    await submitPurchaseAction(purchase, 'withdraw', '  不再需要  ');
    await submitPurchaseAction({ ...purchase, status: 'pending_normal' }, 'withdraw', '');
    await submitPurchaseAction(purchase, 'purchased', '忽略');
    expect(fetchMock.mock.calls.map(([url, init]) => ({ url, body: JSON.parse(String(init?.body)) }))).toEqual([
      { url: '/api/purchases/17/withdraw', body: { version: 2, comment: '不再需要' } },
      { url: '/api/purchases/17/withdraw', body: { version: 2 } },
      { url: '/api/purchases/17/purchased', body: { version: 2 } },
    ]);
  });
});
