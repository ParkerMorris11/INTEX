'use strict';
// Synthetic browser acceptance on an isolated TEST_DATABASE_URL only.
if (!process.env.TEST_DATABASE_URL || !/^postgres(?:ql)?:\/\/[^/]*@(?:127\.0\.0\.1|localhost):\d+\/[^?]*test/.test(process.env.TEST_DATABASE_URL)) {
  throw new Error('Browser verification requires a local disposable test database.');
}
const h = require('../tests/helpers');
const assert = require('node:assert/strict');
const { promisify } = require('node:util');
const { execFile } = require('node:child_process');
const path = require('node:path');
const puppeteer = require('puppeteer-core');
let browser;
async function main() {
  const base = await h.start();
  const staff = await h.signedIn('ai-browser', ['Master / Super Admin']);
  const email = h.trackContactEmail(`browser-${h.RUN}@example.org`);
  const contact = (await h.db.query('INSERT INTO contacts (email,full_name) VALUES ($1,$2) RETURNING id', [email,'TEST Browser'])).rows[0];
  const inquiry = (await h.db.query("INSERT INTO inquiries (contact_id,inquiry_type,message,consent_to_contact) VALUES ($1,'other','TEST browser workflow',TRUE) RETURNING id", [contact.id])).rows[0];
  const pillar = (await h.db.query('SELECT id FROM pillars ORDER BY id LIMIT 1')).rows[0].id;
  const entry = (await h.db.query(`INSERT INTO field_entries
    (client_submission_id,pillar_id,entry_type,entry_date,units_count,people_served,recorded_by,review_status,approved_at,approved_by,is_public)
    VALUES ($1,$2,'wash_station','2095-01-03',2,8,$3,'approved',NOW(),$3,TRUE) RETURNING id`, [h.uuid(),pillar,staff.user.id])).rows[0];
  h.trackEntry(entry.id);
  h.onCleanup(() => h.db.query('DELETE FROM donor_update_drafts WHERE created_by=$1', [staff.user.id]));
  const outbox = async () => (await h.db.query('SELECT COUNT(*)::int AS n FROM email_outbox WHERE inquiry_id=$1',[inquiry.id])).rows[0].n;
  const beforeJobs = await outbox();
  browser = await puppeteer.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setCookie(...[...staff.client.cookies].map(([name,value])=>({name,value,url:base})));
  await page.setViewport({width:360,height:800});
  const go = path => page.goto(base+path,{waitUntil:'load'});
  const click = async selector => {
    await page.bringToFront();
    return Promise.all([page.waitForNavigation({waitUntil:'load'}),page.click(selector)]);
  };
  const text = () => page.$eval('main',el=>el.innerText);
  const fill = (selector,value) => page.$eval(selector,(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
  async function layout(label) {
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),label+' fits 360px');
    console.log('PASS browser: '+label+' at 360px');
  }
  const replyPath=`/admin/crm/${inquiry.id}/draft-reply`;
  await go(replyPath);
  await click('button[value="generate"]');
  await fill('#draft-text','Thank you for reaching out. TEST browser saved wording.');
  await page.focus('#draft-text');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.value),'generate');
  await page.keyboard.press('Tab');
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.keyboard.press('Enter')]);
  await page.reload({waitUntil:'load'});
  assert.match(await page.$eval('#draft-text',el=>el.value),/TEST browser saved wording/);
  const stale=await browser.newPage();
  await stale.goto(base+replyPath,{waitUntil:'load'});
  await click('button[value="approve"]');
  assert.match(await text(),/Approved for manual use/);
  await fill('#draft-text','Changed after approval.');
  await click('button[value="save"]');
  assert.doesNotMatch(await text(),/Approved by staff/);
  await stale.bringToFront();
  await Promise.all([stale.waitForNavigation({waitUntil:'load'}),stale.click('button[value="approve"]')]);
  assert.match(await stale.$eval('main',el=>el.innerText),/Another staff member|changed|Reload/);
  await stale.close();
  await layout('reply form and keyboard save');
  await click('button[value="discard"]');
  assert.equal(await page.$eval('#draft-text',el=>el.value),'');
  assert.equal(await outbox(),beforeJobs);
  console.log('PASS browser: reply persistence, approval invalidation, two-tab conflict, discard, unchanged outbox');
  await go('/admin/donor-updates');
  await fill('[name="start"]','2095-01-01');
  await fill('[name="end"]','2095-01-31');
  await page.select('[name="pillar_id"]',String(pillar));
  await click('main form[action$="/generate"] button');
  const reportPath=new URL(page.url()).pathname;
  assert.match(await text(),/WASH stations built: 2/);
  assert.ok(await page.$(`a[href="/admin/donor-updates/source/${entry.id}"]`));
  await layout('donor review and source table');
  await fill('#introduction','TEST private review wording.');
  await click('button[value="save"]');
  await page.click('[name="reviewed"]');
  await click('button[value="approve"]');
  await click('button[value="use"]');
  assert.doesNotMatch(await text(),/TEST private review wording/);
  assert.match(await page.$eval('blockquote',el=>el.innerText),/Thank you for supporting/);
  await page.emulateMediaType('print');
  assert.equal(await page.$eval('.donor-use',el=>getComputedStyle(el).display),'block');
  await page.emulateMediaType('screen');
  await layout('donor manual-use report');
  await go(`/admin/donor-updates/source/${entry.id}`);
  assert.match(await text(),new RegExp(String(entry.id)));
  await h.db.query('UPDATE field_entries SET units_count=3,version_number=version_number+1 WHERE id=$1',[entry.id]);
  await go(reportPath);
  assert.match(await text(),/Prior approval is invalid/);
  assert.equal(await page.$(`a[href="/admin/donor-updates/source/${entry.id}"]`),null);
  console.log('PASS browser: donor reconciliation, source navigation, approval/use, private wording excluded, print media, stale-source suppression');
  for(const path of ['/health','/','/privacy','/login','/css/tokens.css']) {
    const response=await go(path);assert.equal(response.status(),200);
  }
  console.log('PASS browser: local public/health smoke');
  const smoke = await promisify(execFile)(process.execPath,[path.join(__dirname,'smoke.js')],{
    env:{
      ...process.env,
      BASE_URL:base,
      SMOKE_EMAIL:staff.user.email,
      SMOKE_PASSWORD:staff.user.password
    }
  });
  console.log(smoke.stdout);
}
main().catch(err=>{console.error(err);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();await h.stop();});

