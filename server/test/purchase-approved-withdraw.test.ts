import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { api, login, startTestSystem, type TestContext } from './helpers.js';
import type { PurchaseStatus } from '../../shared/types.js';

let ctx: TestContext;
let cookies: Record<string, string>;
beforeEach(async () => {
  ctx = await startTestSystem(); cookies = {};
  for (const name of ['member-a', 'member-b', 'admin', 'hazard', 'teacher']) cookies[name] = await login(ctx.base, name);
});
afterEach(async () => { await ctx.system.close(); });
const post = (name: string, path: string, body: unknown) => api(ctx.base, cookies[name]!, `/api/purchases${path}`, { method: 'POST', body: JSON.stringify(body) });
async function create(hazardous = false, requestType = 'normal', owner = 'member-a') {
  const response = await post(owner, '', { chemicalName: '撤销测试', specification: '1瓶', purpose: '测试', hazardous, requestType });
  expect(response.status).toBe(201); return (await response.json()).purchase;
}
async function approved(hazardous = false, requestType = 'normal', owner = 'member-a') {
  let p = await create(hazardous, requestType, owner);
  const actor = requestType === 'urgent' ? 'teacher' : hazardous ? 'hazard' : 'admin';
  const response = await post(actor, `/${p.id}/decision`, { decision: 'approved', version: p.version });
  expect(response.status).toBe(200); p = (await response.json()).purchase;
  if (p.status === 'pending_hazardous') p = (await (await post('hazard', `/${p.id}/decision`, { decision: 'approved', version: p.version })).json()).purchase;
  return p;
}
const withdraw = (name: string, p: { id: number; version: number }, comment: unknown = '  不再需要  ') => post(name, `/${p.id}/withdraw`, { version: p.version, ...(comment === undefined ? {} : { comment }) });
const notifications = (id: number) => ctx.system.db.prepare(`SELECT u.username,n.category,n.title,n.body FROM notifications n JOIN users u ON u.id=n.user_id WHERE n.object_id=? AND n.title IN ('采购申请已撤销','已通过的采购申请被撤销') ORDER BY u.username`).all(String(id));
const audits = (id: number) => ctx.system.db.prepare(`SELECT action,actor_id,summary,details_json FROM audit_logs WHERE object_type='purchase' AND object_id=? AND action LIKE 'purchase_withdraw%'`).all(String(id)) as Array<{ action: string; actor_id: number; summary: string; details_json: string }>;
const get = async (path: string, actor = 'teacher') => (await api(ctx.base, cookies[actor]!, `/api/purchases${path}`)).json();

describe('approved withdrawal specification 1 and 3.1', () => {
  it.each([false, true])('applicant can withdraw own approved purchase, hazardous=%s', async (hazardous) => {
    const p = await approved(hazardous); const response = await withdraw('member-a', p);
    expect(response.status).toBe(200); const result = (await response.json()).purchase;
    expect(result).toMatchObject({ status: 'withdrawn', version: p.version + 1 });
    expect(result.withdrawnAt).toEqual(expect.any(String)); expect(Number.isNaN(Date.parse(result.withdrawnAt))).toBe(false);
    const audit = audits(p.id); expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ action: 'purchase_withdraw_approved', actor_id: p.applicant.id, summary: '撤销已通过的采购申请：撤销测试（原因：不再需要）' });
    expect(JSON.parse(audit[0]!.details_json)).toEqual({ fromStatus: 'approved', status: 'withdrawn', reason: '不再需要', selfWithdraw: true });
    expect(notifications(p.id)).toEqual((hazardous ? ['hazard', 'teacher'] : ['admin', 'teacher']).map(username => ({ username, category: hazardous ? 'hazardous' : 'approval', title: '已通过的采购申请被撤销', body: `${p.applicant.displayName} 撤销了已通过的采购申请：撤销测试（原因：不再需要）` })));
    const pending = await create();
    expect((await post('member-a', `/${pending.id}/withdraw`, { version: pending.version })).status).toBe(200);
    expect(audits(pending.id)).toHaveLength(1); expect(audits(pending.id)[0]!.action).toBe('purchase_withdraw');
  });

  it.each([{}, { comment: '' }, { comment: ' \n ' }])('rejects missing/blank reason without writes: %j', async body => {
    const p = await approved(); const response = await post('member-a', `/${p.id}/withdraw`, { version: p.version, ...body });
    expect(response.status).toBe(400); expect(await response.text()).toContain('撤销已通过的申请必须填写原因');
    expect((await get('')).purchases.find((item: { id: number }) => item.id === p.id)).toMatchObject({ status: 'approved', version: p.version });
    expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEqual([]);
  });

  it('validates trimmed maximum length and strict schema', async () => {
    const p = await approved();
    for (const body of [{ comment: '字'.repeat(501) }, { comment: 42 }, { comment: '原因', extra: true }, { comment: '原因', version: 0 }]) {
      expect((await post('member-a', `/${p.id}/withdraw`, { version: p.version, ...body })).status).toBe(400);
    }
    expect((await withdraw('member-a', p, ` ${'字'.repeat(500)} `)).status).toBe(200);
  });

  // Explicit role capability sets from spec 1.2, independent of the production helper.
  it.each([['member-b', false, 403], ['member-b', true, 403], ['admin', false, 200], ['admin', true, 403], ['hazard', false, 403], ['hazard', true, 200], ['teacher', false, 200], ['teacher', true, 200]] as const)('%s hazardous=%s => %s', async (actor, hazardous, status) => {
    const p = await approved(hazardous); const response = await withdraw(actor, p); expect(response.status).toBe(status);
    if (status === 403) { expect(await response.text()).toContain('只有申请人、对应采购人或老师可以撤销已通过的申请'); expect(audits(p.id)).toEqual([]); return; }
    const audit = audits(p.id); expect(audit).toHaveLength(1);
    const user = ctx.system.db.prepare('SELECT id,display_name FROM users WHERE username=?').get(actor) as { id: number; display_name: string };
    expect(audit[0]!.actor_id).toBe(user.id); expect(JSON.parse(audit[0]!.details_json).selfWithdraw).toBe(false);
    const taskRoles = hazardous ? ['hazard', 'teacher'] : ['admin', 'teacher'];
    expect(notifications(p.id)).toEqual([...taskRoles.filter(name => name !== actor).map(username => ({ username, category: hazardous ? 'hazardous' : 'approval', title: '已通过的采购申请被撤销', body: `${user.display_name} 撤销了已通过的采购申请：撤销测试（原因：不再需要）` })), { username: 'member-a', category: 'approval', title: '采购申请已撤销', body: `${user.display_name} 撤销了您已通过的采购申请：撤销测试（原因：不再需要）` }].sort((a, b) => a.username.localeCompare(b.username)));
  });

  it.each(['purchased', 'rejected', 'withdrawn'] as const)('terminal %s returns conflict for owner and other actors', async status => {
    const p = await approved(); ctx.system.db.prepare('UPDATE purchases SET status=? WHERE id=?').run(status, p.id);
    for (const actor of ['member-a', 'member-b', 'teacher']) { const response = await withdraw(actor, p); expect(response.status).toBe(409); expect(await response.text()).toContain('当前状态不能撤销'); }
    expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEqual([]);
  });
  it('rejects stale version without audit or notifications', async () => {
    const p = await approved(); const response = await withdraw('member-a', { ...p, version: p.version - 1 });
    expect(response.status).toBe(409); expect(await response.text()).toContain('申请已被其他人修改');
    expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEqual([]);
  });
  it.each([false, true])('excludes disabled preferences, inactive recipients and self even when owner is a buyer: %s', async hazardous => {
    const owner = hazardous ? 'hazard' : 'admin'; const p = await approved(hazardous, 'normal', owner);
    expect((await withdraw(owner, p)).status).toBe(200);
    expect(notifications(p.id).map(row => row.username)).toEqual(['teacher']);
    for (const mode of ['preference', 'inactive']) {
      const next = await approved(hazardous);
      if (mode === 'preference') await api(ctx.base, cookies[owner]!, '/api/notifications/preferences', { method: 'PUT', body: JSON.stringify({ category: hazardous ? 'hazardous' : 'approval', enabled: false }) });
      else ctx.system.db.prepare('UPDATE users SET active=0 WHERE username=?').run('teacher');
      expect((await withdraw('member-a', next)).status).toBe(200);
      expect(notifications(next.id).map(row => row.username)).toEqual(mode === 'preference' ? ['teacher'] : []);
    }
  });
  it.each([[false, 'normal'], [false, 'urgent'], [true, 'normal']] as const)('removes active queues and counts but retains weekly membership: %s %s', async (hazardous, requestType) => {
    const p = await approved(hazardous, requestType); const actor = hazardous ? 'hazard' : 'admin';
    const before = await get('/tasks/summary', actor); const weeksBefore = await get('/catalog/normal/weeks');
    expect((await withdraw('member-a', p)).status).toBe(200);
    expect((await get('/tasks/summary', actor)).procurementCount).toBe(before.procurementCount - 1);
    for (const path of ['/tasks/procurement', '/catalog/urgent', '/catalog/hazardous']) expect((await get(path)).purchases.map((item: { id: number }) => item.id)).not.toContain(p.id);
    if (!hazardous && requestType === 'normal') {
      expect(ctx.system.db.prepare('SELECT * FROM purchase_weekly_entries WHERE purchase_id=?').all(p.id)).toHaveLength(1);
      expect((await get('/catalog/normal')).purchases.find((item: { id: number }) => item.id === p.id).status).toBe('withdrawn');
      const after = await get('/catalog/normal/weeks'); expect(after.weeks[0].approvedCount).toBe(weeksBefore.weeks[0].approvedCount - 1); expect(after.weeks[0].count).toBe(weeksBefore.weeks[0].count);
    }
  });
  it.each(['pending_normal', 'pending_super', 'pending_hazardous', 'deferred', 'deferred_hazardous'] as PurchaseStatus[])('preserves legacy %s permission, no reason, audit and notifications', async status => {
    const hazardous = status.includes('hazardous'); const p = await create(hazardous, status === 'pending_super' ? 'urgent' : 'normal');
    ctx.system.db.prepare('UPDATE purchases SET status=? WHERE id=?').run(status, p.id);
    for (const actor of ['member-b', 'admin', 'hazard', 'teacher']) { const response = await post(actor, `/${p.id}/withdraw`, { version: p.version }); expect(response.status).toBe(403); expect(await response.text()).toContain('只能撤销自己的申请'); }
    expect((await post('member-a', `/${p.id}/withdraw`, { version: p.version })).status).toBe(200);
    expect(audits(p.id)).toEqual([{ action: 'purchase_withdraw', actor_id: p.applicant.id, summary: '撤销采购申请：撤销测试', details_json: '{}' }]);
    const names = status === 'pending_super' ? ['teacher'] : hazardous ? ['hazard', 'teacher'] : ['admin', 'teacher'];
    expect(notifications(p.id)).toEqual(names.map(username => ({ username, category: status === 'pending_super' ? 'purchase_urgent' : hazardous ? 'hazardous' : 'purchase_normal', title: '采购申请已撤销', body: `${p.applicant.displayName} 撤销了 撤销测试 的申请` })));
  });
});
