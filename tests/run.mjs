// Acceptance tests (PRD section 7, BR-01..BR-10). Run: node tests/run.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = 'file://' + root + '/index.html';
const S = f => path.join(root, 'samples', f);
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name, extra ?? ''); } };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
const external = []; page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) external.push(r.url()); });
await page.goto(url);
await page.evaluate(() => localStorage.clear()); await page.reload();

console.log('BR-01 / BR-03 classify');
const c = await page.evaluate(() => { const k = DRT.classify; return {
  g: k(1000, 899).health_status, y90: k(1000, 900).health_status, y100: k(1000, 1000).health_status, r: k(1000, 1001).health_status,
  zz: k(0, 0).health_status, nb: k(0, 5).health_status, p: k(1000, 900).usage_pct }; });
ok(c.g==='green', '<90% green'); ok(c.y90==='yellow', '=90% yellow'); ok(c.y100==='yellow', '=100% yellow'); ok(c.r==='red', '>100% red');
ok(c.zz===null, 'budget=0 & actual=0 -> "-"'); ok(c.nb==='no_budget', 'budget=0 & actual>0 -> no_budget'); ok(c.p===0.9, 'usage_pct');

console.log('US-02 empty state (never imported)');
ok((await page.textContent('#app')).includes('ยังไม่มีข้อมูลที่ยืนยัน'), 'empty state shown');

console.log('FR-08 / BR-02 role: Executive has no import');
ok(await page.locator('#nav a', { hasText: 'นำเข้าข้อมูล' }).count() === 0, 'no import nav for Executive');
await page.goto(url + '#/import');
ok((await page.textContent('#app')).includes('สำหรับฝ่ายบัญชี'), 'import page blocked for Executive');
ok(await page.locator('#impFile').count() === 0, 'no upload control for Executive');

console.log('US-01 import valid file (Accounting)');
await page.click('[data-role="Accounting"]');
await page.goto(url + '#/import');
await page.selectOption('#impBrand', 'WAG');
await page.setInputFiles('#impFile', S('template_capex_WAG.xlsx'));
await page.waitForSelector('[data-act="confirm"]');
let txt = await page.textContent('#app');
ok(txt.includes('template_capex_WAG.xlsx') && txt.includes('ตัวอย่างก่อนยืนยัน'), 'preview shown');
ok(await page.locator('[data-act="confirm"]').isEnabled(), 'confirm enabled (no errors)');
ok(txt.includes('สาขาตัวอย่าง C') && txt.includes('ใหม่'), 'new branches flagged');
// BR-07: empty cell none here, but cell_empty not present; BR-05: draft invisible to Executive
await page.click('[data-role="Executive"]');
await page.goto(url + '#/');
ok((await page.textContent('#app')).includes('ยังไม่มีข้อมูลที่ยืนยัน'), 'BR-05 draft not visible to Executive');
await page.click('[data-role="Accounting"]');
ok((await page.textContent('#app')).includes('draft รอยืนยัน'), 'Accounting sees pending draft banner');
await page.goto(url + '#/import'); await page.click('[data-act="confirm"]');
ok((await page.textContent('#app')).includes('ยืนยันแล้ว'), 'confirmed');

console.log('US-02 / US-03 executive views');
await page.click('[data-role="Executive"]'); await page.goto(url + '#/');
txt = await page.textContent('#app');
// WAG totals: budget 1,000,000+200,000+500,000 + 800,000+150,000+400,000 + 900,000+0+300,000 = 4,250,000 ; actual 850+190+520 + 900+120+100 + 600+5+300 = 3,585,000
ok(txt.includes('4,250,000') && txt.includes('3,585,000'), 'overview totals correct', txt.slice(0, 300));
ok(txt.includes('−665,000'), 'variance shown');
await page.click('a[href="#/brand/WAG"]');
txt = await page.textContent('#branchList');
ok(txt.includes('สาขาตัวอย่าง A') && txt.includes('สาขาตัวอย่าง B') && txt.includes('สาขาตัวอย่าง C'), 'all branches listed');
// A: budget 1,700,000 actual 1,560,000 => 91.8% yellow ; B: 1,350,000 / 1,120,000 = 83% green ; C: 1,200,000 / 905,000 = 75% green
const rows = await page.$$eval('#branchList tbody tr', rs => rs.map(r => r.textContent.replace(/\s+/g,' ')));
ok(rows[0].includes('สาขาตัวอย่าง A') && rows[0].includes('ใกล้เกินงบ') && rows[0].includes('91.8%'), 'A is yellow 91.8%, sorted first', rows[0]);
ok(rows.find(r => r.includes('สาขาตัวอย่าง B')).includes('ปกติ'), 'B green');
await page.click('#branchList a:has-text("สาขาตัวอย่าง B")'); await page.waitForSelector('tfoot');
txt = await page.textContent('#app');
ok(txt.includes('งานก่อสร้าง') && txt.includes('ระบบไฟฟ้า') && txt.includes('อุปกรณ์') && txt.includes('112.5%') && txt.includes('เกินงบ'), 'branch detail by category with red category (112.5%)');
ok(await page.locator('[data-act="confirm"]').count() === 0, 'no confirm button for Executive');

console.log('BR-04 partial update keeps other branches; draft hidden until confirm');
await page.click('[data-role="Accounting"]'); await page.goto(url + '#/import');
await page.setInputFiles('#impFile', S('update_only_T001.xlsx'));
await page.waitForSelector('[data-act="confirm"]');
txt = await page.textContent('#app');
ok(!txt.includes('สาขาตัวอย่าง A ใหม่') && !/T-001\s*ใหม่/.test(txt), 'matched by branch_code -> not new');
await page.click('[data-role="Executive"]'); await page.goto(url + '#/brand/WAG');
ok((await page.textContent('#branchList')).includes('91.8%'), 'executive still sees old A figures while draft pending');
await page.click('[data-role="Accounting"]'); await page.goto(url + '#/import'); await page.click('[data-act="confirm"]');
await page.click('[data-role="Executive"]'); await page.goto(url + '#/brand/WAG');
txt = await page.textContent('#branchList');
ok(txt.includes('สาขาตัวอย่าง B') && txt.includes('สาขาตัวอย่าง C'), 'branches not in new file retained (BR-04)');
ok(txt.includes('1,830,000') || txt.includes('1,830,000'), 'A updated (actual 1,830,000)', txt.slice(0,300));

console.log('Row errors block confirm (BR-06, dup branch)');
await page.click('[data-role="Accounting"]'); await page.goto(url + '#/import');
await page.setInputFiles('#impFile', S('error_rows.xlsx'));
await page.waitForSelector('.issues');
txt = await page.textContent('#app');
ok(txt.includes('ค่าติดลบ') && txt.includes('ไม่ใช่ตัวเลข') && txt.includes('สาขาซ้ำ'), 'negative/text/duplicate reported with sheet,row,col');
ok(txt.includes('แถว 2 คอลัมน์ C'), 'position reported (row 2 col C)');
ok(txt.includes('เซลล์ว่าง'), 'BR-07 empty cell warning');
ok(await page.locator('[data-act="confirm"]').isDisabled(), 'confirm disabled when errors');
await page.click('[data-act="discard"]');

console.log('Structural rejection');
for (const [f, needle] of [['error_missing_sheet.xlsx', 'ไม่พบชีต "actual"'], ['error_no_branch_column.xlsx', 'ไม่มีคอลัมน์สาขา']]) {
  await page.setInputFiles('#impFile', S(f)); await page.waitForSelector('.banner.err');
  txt = await page.textContent('#app'); ok(txt.includes('ไฟล์ถูกปฏิเสธ') && txt.includes(needle), f + ' rejected with Thai message', txt.slice(0,300));
}
await page.click('[data-lang="en"]'); 
ok((await page.textContent('#app')).includes('has no branch column'), 'validation message switches to English');
ok(await page.locator('[data-act="confirm"]').count() === 0, 'rejected file creates no draft');
await page.click('[data-lang="th"]');

console.log('Bad file / non-xlsx');
await page.setInputFiles('#impFile', { name: 'x.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('not a zip') });
await page.waitForSelector('.banner.err'); ok((await page.textContent('#app')).includes('ไม่ใช่ .xlsx'), 'garbage file rejected');

console.log('Sample data + backup round-trip');
await page.click('[data-act="sample"]');
await page.click('[data-role="Executive"]'); await page.goto(url + '#/');
ok(await page.locator('a.card[href^="#/brand/"]').count() === 3, '3 brand cards');
const json = await page.evaluate(() => DRT.Store.exportJSON());
await page.evaluate(() => DRT.Store.reset()); await page.reload();
ok((await page.textContent('#app')).includes('ยังไม่มีข้อมูลที่ยืนยัน'), 'reset -> empty');
await page.evaluate(j => DRT.Store.importJSON(j), json); await page.reload();
ok(await page.locator('a.card[href^="#/brand/"]').count() === 3, 'JSON import restores data');
const bad = await page.evaluate(() => { try { DRT.Store.importJSON('{"x":1}'); return false; } catch (e) { return e.message === 'bad_backup'; } });
ok(bad, 'invalid backup rejected');

console.log('XSS safety');
await page.evaluate(() => { const r = DRT.analyzeSheets({budget:[['branch_name','a'],['<img src=x onerror=window.__x=1>',1]], actual:[['branch_name','a'],['<img src=x onerror=window.__x=1>',1]]}, {branches:[],categories:[]});
  const b = DRT.Store.createDraft('QW','x.xlsx',r); DRT.Store.confirmDraft(b.batch_id); });
await page.goto(url + '#/brand/QW'); await page.reload();
ok(await page.evaluate(() => window.__x === undefined), 'branch name is escaped');

console.log('Charts (overview / brand / branch)');
await page.goto(url + '#/'); await page.reload();
ok(await page.locator('.chart').count() >= 2, 'overview has charts');
ok((await page.textContent('#app')).includes('สัดส่วนค่าใช้จ่ายจริงแยกแบรนด์'), 'brand share chart');
await page.click('[data-brand="QW"]');
let lbl = await page.$$eval('.chips ~ div a.cr .nm', e => e.map(x => x.textContent));
ok(lbl.length > 0 && lbl.every(x => !x.includes('WAG')), 'brand filter chip limits branch usage chart');
await page.click('[data-brand="ALL"]'); ok(await page.locator('[data-act="toggleAll"]').count() === 1, 'show-all toggle when >10 branches');
await page.goto(url + '#/brand/WAG'); ok(await page.locator('.chart').count() === 2, 'brand page: usage + budget-vs-actual by branch');
await page.click('#branchList a'); await page.waitForSelector('tfoot'); ok((await page.textContent('.chart h2')).includes('รายหมวด'), 'branch page: category chart');

console.log('Mobile 360px (NFR-01, US-02)');
const mp = await ctx.newPage(); await mp.setViewportSize({ width: 360, height: 780 }); await mp.goto(url);
await mp.goto(url + '#/'); await mp.evaluate(()=>{DRT.Store.reset(); DRT.loadSample();});
for (const h of ['#/', '#/brand/WAG']) { await mp.goto(url + h); await mp.reload();
  ok(await mp.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no horizontal scroll at 360px ' + h); }
await mp.goto(url + '#/brand/WAG'); await mp.click('#branchList tbody tr:first-child a'); 
ok(await mp.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'branch detail no h-scroll at 360px');
await mp.goto(url + '#/'); await mp.reload(); if (process.env.SHOTS) await mp.screenshot({ path: process.env.SHOTS + '/mobile-overview.png', fullPage: true });
await page.goto(url + '#/'); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/desktop-overview.png', fullPage: true });
await page.goto(url + '#/brand/WAG'); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/desktop-brand.png', fullPage: true });

console.log('No external network / console errors');
ok(external.length === 0, 'no external requests', external.join(','));
ok(errors.length === 0, 'no page errors', errors.join(' | '));
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
