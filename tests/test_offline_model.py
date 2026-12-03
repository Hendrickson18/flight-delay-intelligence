"""Integration checks against the genuine preserved Databricks V2 classifications.
Run: python tests/test_offline_model.py (requires Playwright and local chromium)
"""
import asyncio, datetime, gzip, json, base64
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
CSS=(ROOT/'assets/css/styles.css').read_text()
DATA=(ROOT/'assets/js/data.js').read_text()
EXTRA=(ROOT/'assets/js/extra-data.js').read_text()
PRED=(ROOT/'assets/js/route-date-v2.js').read_text()
MAP='data:image/svg+xml;base64,'+base64.b64encode((ROOT/'assets/img/us-contiguous-geographic.svg').read_bytes()).decode()
APP=(ROOT/'assets/js/app.js').read_text().replace('assets/img/us-contiguous-geographic.svg',MAP)
NAMES=(ROOT/'assets/js/airport-names.js').read_text()
COORDS=(ROOT/'assets/js/airport-coordinates-extra.js').read_text()
PLANE='data:image/webp;base64,'+base64.b64encode((ROOT/'assets/img/aircraft-hero.webp').read_bytes()).decode()
ADV_DATA=(ROOT/'assets/js/advanced-rf-data.js').read_text()
ADV=(ROOT/'assets/js/advanced-rf.js').read_text()
def inline_page(name):
    html=(ROOT/f'{name}.html').read_text()
    html=html.replace('<link rel="stylesheet" href="assets/css/styles.css">',f'<style>{CSS}</style>')
    for f in ['data','extra-data','route-date-v2','config','app','airport-names','airport-coordinates-extra']:
        html=html.replace(f'<script defer src="assets/js/{f}.js"></script>','')
    for f in ['advanced-rf-data','advanced-rf']:
        html=html.replace(f'<script defer src="assets/js/{f}.js"></script>','')
    html=html.replace('src="assets/img/aircraft-hero.webp"',f'src="{PLANE}"')
    return html.replace('</body>',f'<script>{DATA}</script><script>{EXTRA}</script><script>{PRED}</script><script>{NAMES}</script><script>{COORDS}</script><script>{ADV_DATA}</script><script>{ADV}</script><script>{APP}</script></body>')
async def show(page,name):
    await page.set_content(inline_page(name),wait_until='load')
WORKING=[('JFK','LAX'),('LAX','SFO'),('ORD','LGA'),('DEN','PHX'),('ATL','MCO'),('DFW','LAX'),('SEA','SFO'),('BOS','JFK'),('BUF','JFK'),('MIA','JFK')]
MISSING=[('JFK','LGA'),('EWR','LGA'),('BUF','HNL')]

async def main():
  checks={}
  needed={(a,b) for a,b in WORKING}
  target_dates=['2026-12-15','2027-01-04','2027-06-19','2028-02-29']
  with gzip.open(ROOT/'research/exports/route-date-v2-databricks-export.json.gz','rt') as f:
    for line in f:
      d=json.loads(line);key=(d['origin'],d['destination'])
      if key in needed:
        checks[(key,d['month'],d['weekday'])]=(d['delay_class'],d['training_route_count'])
    async with async_playwright() as p:
      browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
      desktop=await browser.new_page(viewport={'width':1440,'height':900})
      errors=[];desktop.on('pageerror', lambda err:errors.append(str(err)))
      for name in ['index','explore','predict','methodology','models','japan']:
        await show(desktop,name)
        assert await desktop.locator('main').count()==1,name
        assert await desktop.locator('nav a[href="index.html"]').count()>0,name
        assert not errors, (name,errors)
      await show(desktop,'predict')
      assert await desktop.evaluate('window.FDI_ROUTE_DATE_V2.routeCount')==6558
      assert await desktop.evaluate('window.FDI_ROUTE_DATE_V2.predictionCount')==550872
      assert 'Precomputed V2 available' in await desktop.locator('#route-model-status').inner_text()
      assert 'model not deployed yet' not in (await desktop.locator('body').inner_text()).lower()
      assert await desktop.locator('[data-example-origin]').count()==13
      assert await desktop.locator('#f-date').count()==1
      for old in ['#f-dep','#f-arr','#f-airline']:
        assert await desktop.locator(old).count()==1
      for a,b in WORKING:
        await desktop.select_option('#f-from',a)
        await desktop.select_option('#f-to',b)
        for date in target_dates:
          await desktop.fill('#f-date',date)
          await desktop.locator('#v2-predict').click()
          assert await desktop.locator('#flight-response').get_attribute('data-status')=='predicted', (a,b,date)
          actual=await desktop.locator('#flight-response').inner_text()
          dt=datetime.date.fromisoformat(date);expected,flights=checks[((a,b),dt.month,dt.isoweekday())]
          expected_text=('DELAYED' if expected else 'NOT DELAYED')
          assert f'as {expected_text}' in actual, (a,b,date,expected_text,actual[:300])
          assert f'{flights:,}' in actual,(a,b,date,flights)
      for a,b in MISSING:
        await desktop.select_option('#f-from',a);await desktop.select_option('#f-to',b)
        await desktop.fill('#f-date','2026-12-15')
        await desktop.locator('#v2-predict').click()
        assert await desktop.locator('#flight-response').get_attribute('data-status')=='error',(a,b)
        msg=await desktop.locator('#flight-response').inner_text()
        assert 'No supported historical route' in msg and 'This does not mean no nonstop flight exists' in msg
      await desktop.select_option('#f-from','JFK');await desktop.select_option('#f-to','JFK');await desktop.locator('#v2-predict').click()
      assert 'different airports' in await desktop.locator('#flight-response').inner_text()
      # Make sure changing an input invalidates an old result.
      await desktop.select_option('#f-to','LAX');assert await desktop.locator('#flight-response').get_attribute('data-status')=='changed'
      assert not errors,errors
      print('Desktop: all 6 pages, exact exported classifications on 40 route-date combinations, 3 unsupported pairs, and validation passed')
      mobile=await browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
      for name in ['index','explore','predict','methodology','models','japan']:
        await show(mobile,name)
        overflow=await mobile.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        assert overflow<=3,(name,overflow)
      await show(mobile,'predict')
      await mobile.select_option('#f-from','JFK');await mobile.select_option('#f-to','LAX');await mobile.fill('#f-date','2026-12-15')
      await mobile.locator('#v2-predict').click()
      assert await mobile.locator('#flight-response').get_attribute('data-status')=='predicted'
      await mobile.evaluate('window.scrollTo(0,0)')
      await mobile.screenshot(path=str(ROOT/'tests'/'predict-v5-mobile.png'),full_page=True)
      await show(desktop,'predict')
      await desktop.select_option('#f-from','JFK');await desktop.select_option('#f-to','LAX');await desktop.fill('#f-date','2026-12-15');await desktop.locator('#v2-predict').click()
      await desktop.evaluate('window.scrollTo(0,0)')
      await desktop.screenshot(path=str(ROOT/'tests'/'predict-v5-desktop.png'),full_page=True)
      print('Mobile: all 6 pages free of horizontal overflow; offline V2 result works on mobile')
      await browser.close()
if __name__=='__main__':asyncio.run(main())
