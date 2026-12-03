"""Dependency-free site smoke tests (requires Playwright only for browser testing).

This environment blocks browser navigation to file:// and localhost, so test pages
are assembled into about:blank with the same production CSS, data and JS.
"""
from pathlib import Path
import asyncio, base64
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
CSS = (ROOT / 'assets/css/styles.css').read_text()
DATA = (ROOT / 'assets/js/data.js').read_text()
EXTRA = (ROOT / 'assets/js/extra-data.js').read_text()
MAP = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / 'assets/img/us-contiguous-geographic.svg').read_bytes()).decode()
JS = (ROOT / 'assets/js/app.js').read_text().replace('assets/img/us-contiguous-geographic.svg', MAP)
NAMES = (ROOT / 'assets/js/airport-names.js').read_text()
COORDS = (ROOT / 'assets/js/airport-coordinates-extra.js').read_text()
PRED = (ROOT / 'assets/js/route-date-v2.js').read_text()
PLANE = 'data:image/webp;base64,' + base64.b64encode((ROOT / 'assets/img/aircraft-hero.webp').read_bytes()).decode()
PAGES = ['index', 'explore', 'predict', 'methodology', 'models', 'japan']

ADV_DATA=(ROOT/'assets/js/advanced-rf-data.js').read_text()
ADV=(ROOT/'assets/js/advanced-rf.js').read_text()
def inline_page(name):
    html = (ROOT / f'{name}.html').read_text()
    html = html.replace('<link rel="stylesheet" href="assets/css/styles.css">', f'<style>{CSS}</style>')
    html = html.replace('<script defer src="assets/js/data.js"></script>', '')
    html = html.replace('<script defer src="assets/js/extra-data.js"></script>', '')
    html = html.replace('<script defer src="assets/js/app.js"></script>', '')
    html = html.replace('<script defer src="assets/js/airport-names.js"></script>', '')
    html = html.replace('<script defer src="assets/js/airport-coordinates-extra.js"></script>', '')
    html = html.replace('<script defer src="assets/js/config.js"></script>', '')
    html = html.replace('<script defer src="assets/js/route-date-v2.js"></script>', '')
    for f in ['advanced-rf-data','advanced-rf']:
        html=html.replace(f'<script defer src="assets/js/{f}.js"></script>','')
    html = html.replace('src="assets/img/aircraft-hero.webp"', f'src="{PLANE}"')
    return html.replace('</body>', f'<script>{DATA}</script><script>{EXTRA}</script><script>{PRED if name=="predict" else ""}</script><script>{NAMES}</script><script>{COORDS}</script><script>{ADV_DATA}</script><script>{ADV}</script><script>{JS}</script></body>')

async def check_page(pg, name):
    errs=[]
    def on_error(e): errs.append(str(e))
    pg.on('pageerror', on_error)
    await pg.set_content(inline_page(name), wait_until='load')
    assert await pg.locator('main').count() == 1, name
    assert await pg.locator('nav a[href="index.html"]').count() >= 1, name
    assert not errs, (name, errs)
    pg.remove_listener('pageerror', on_error)

async def main():
  async with async_playwright() as p:
    browser = await p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-gpu'])
    page = await browser.new_page(viewport={'width':1440,'height':900}, device_scale_factor=1)
    for name in PAGES:
      await check_page(page, name)
      print('OK page:', name)
    # Real dataset interactions
    await check_page(page,'explore')
    assert '21.57%' in await page.locator('#explore-kpis').inner_text()
    await page.select_option('#airline-filter','DL')
    assert '2,730,661' in await page.locator('#explore-kpis').inner_text()
    assert 'Delta' in await page.locator('#selected-airline-note').inner_text()
    await page.select_option('#sort-airlines','volume')
    await page.click('#advanced-toggle')
    assert await page.locator('#advanced-fields').is_visible()
    await page.click('#reset-filters')
    assert await page.locator('#airline-filter').input_value()=='all'
    await page.click('[data-map-tab="route"]')
    assert await page.locator('#route-from').count()==1
    assert await page.locator('#route-to').count()==1
    assert await page.locator('#route-search-from, #route-search-to').count()==0
    await page.select_option('#route-from','SFO')
    assert 'SFO' in await page.locator('#airport-map').inner_text()
    # Verified airport export and indexed route lookup
    await page.click('[data-map-tab="airport"]')
    assert await page.locator('#airport-picker').count()==1
    assert await page.locator('#airport-map .map-viewport').count()==1
    assert 'Panama City, FL' in await page.locator('#airport-picker').inner_text()
    assert 'Escanaba, MI' in await page.locator('#airport-picker').inner_text()
    assert '874,614' in await page.locator('#airport-side').inner_text()
    assert await page.locator('#map-bottom .outbound-row').count()==5
    assert await page.locator('#airport-search, #route-search-from, #route-search-to').count()==0
    assert await page.locator('.volume-bar').count()==24
    assert 'Flight volume by departure hour' in await page.locator('.analytics-stack').inner_text()
    assert '363 airports' in await page.locator('#airport-side').inner_text()
    await page.select_option('#airport-rank-sort','rate')
    await page.select_option('#airport-picker','LAX')
    assert '518,251' in await page.locator('#airport-side').inner_text()
    assert '18.75%' in await page.locator('#airport-side').inner_text()
    await page.click('[data-map-tab="route"]')
    await page.select_option('#route-from','BUF')
    await page.select_option('#route-to','JFK')
    assert '5,162' in await page.locator('#airport-side').inner_text()
    assert '1,018' in await page.locator('#airport-side').inner_text()
    # Map must stay centered across selections and its center should survive a rerender.
    await page.locator('[data-map-zoom="in"]').click()
    before=await page.locator('.map-viewport').evaluate('(el)=>({left:el.scrollLeft,max:el.scrollWidth-el.clientWidth})')
    assert before['max']>0 and abs(before['left']-before['max']/2)<3, before
    await page.select_option('#route-to','LAX')
    after=await page.locator('.map-viewport').evaluate('(el)=>({left:el.scrollLeft,max:el.scrollWidth-el.clientWidth})')
    assert abs(after['left']-after['max']/2)<3, after
    await page.locator('[data-map-zoom="reset"]').click()
    assert await page.locator('.map-viewport').evaluate('(el)=>el.scrollLeft')==0
    await page.locator('[data-map-zoom="in"]').click()
    assert '--map-zoom:1.25' in (await page.locator('#airport-map .map-canvas').get_attribute('style'))
    assert await page.locator('.period-cell[title]').count()==28
    assert await page.locator('.heatmap-insight').count()==3
    print('OK explore filters, 363 airport summaries, route statistics and real heatmap')
    await check_page(page,'predict')
    assert await page.locator('#f-from-search, #f-to-search').count()==0
    await page.click('#v2-predict')
    assert 'Complete all three fields' in await page.locator('#flight-response').inner_text()
    assert await page.locator('#f-dep').count()==1
    assert await page.locator('#f-arr').count()==1
    assert await page.locator('#f-airline').count()==1
    assert await page.locator('[data-example-origin]').count()==13
    await page.click('[data-example-origin="JFK"][data-example-dest="LAX"]')
    assert await page.locator('#f-from').input_value()=='JFK'
    assert await page.locator('#f-to').input_value()=='LAX'
    assert 'Los Angeles, CA' in await page.locator('#preview-to-name').inner_text()
    assert 'Panama City, FL' in await page.locator('#f-from').inner_text()
    assert 'Escanaba, MI' in await page.locator('#f-from').inner_text()
    await page.fill('#f-date','2026-12-15')
    await page.click('#v2-predict')
    assert await page.locator('#flight-response').get_attribute('data-status')=='predicted'
    assert 'Los Angeles, CA' in await page.locator('#flight-response').inner_text()
    assert 'route-date-logreg-v2' in await page.locator('#flight-response').inner_text()
    assert '22,163' in await page.locator('#flight-response').inner_text()
    await page.select_option('#f-to','ORD')
    assert 'Ready to search' in await page.locator('#flight-response').inner_text()
    print('OK six-input form, separate three-input predictor, 13 examples, and genuine V2 MLlib output')
    await check_page(page,'methodology')
    assert all([not await page.locator(f'#phase-body-{i}').is_visible() for i in (1,2,3)])
    await page.click('[data-toggle-phase="1"]')
    await page.locator('[data-toggle-phase="2"]').scroll_into_view_if_needed()
    await page.wait_for_timeout(650)
    before=await page.locator('[data-toggle-phase="2"]').evaluate('(el)=>el.getBoundingClientRect().top')
    await page.click('[data-toggle-phase="2"]')
    await page.wait_for_timeout(80)
    after=await page.locator('[data-toggle-phase="2"]').evaluate('(el)=>el.getBoundingClientRect().top')
    assert abs(after-before) < 15, (before,after,'Methodology accordion scrolled unexpectedly')
    assert await page.locator('#phase-body-2').is_visible()
    assert not await page.locator('#phase-body-1').is_visible()
    assert await page.locator('#phase-body-2 .research-figure').count()==2
    await page.click('[data-figure-id="phase2-shap"]')
    assert await page.locator('#research-figure-dialog').is_visible()
    assert 'SHAP' in await page.locator('#figure-dialog-title').inner_text()
    await page.click('#figure-close')
    assert not await page.locator('#research-figure-dialog').is_visible()
    await page.click('[data-toggle-phase="3"]')
    assert await page.locator('#phase-body-3 .notebook-proof').count()==3
    assert '19076194' in await page.locator('#phase-body-3').inner_text()
    await page.click('[data-toggle-phase="1"]')
    assert await page.locator('#phase-body-1 .research-figure').count()==4
    print('OK methodology accordion')
    await check_page(page,'models')
    await page.click('[data-model-phase="phase2"]')
    assert 'XGBoost' in await page.locator('#lab-selected').inner_text()
    assert '0.687' in await page.locator('#lab-selected').inner_text()
    await page.click('[data-model-key="lr2"]')
    assert 'Logistic Regression' in await page.locator('#lab-selected').inner_text()
    assert await page.locator('.research-figure').count()==3
    await page.click('[data-figure-id="phase2-roc"]')
    assert await page.locator('#research-figure-dialog').is_visible()
    await page.keyboard.press('Escape')
    print('OK model lab tabs and metrics')
    await check_page(page,'japan')
    await page.click('[data-country-tab="rail"]')
    assert 'Shinkansen' in await page.locator('#country-detail').inner_text()
    await page.click('[data-country-tab="punctuality"]')
    assert '78.88%' in await page.locator('#country-detail').inner_text()
    await page.click('[data-cirium-year="2024"]')
    assert '83.46%' in await page.locator('#country-detail').inner_text()
    print('OK international comparison tabs')
    # mobile all routes, overflow, navigation
    mobile=await browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
    for name in PAGES:
      await check_page(mobile,name)
      overflow=await mobile.evaluate('document.documentElement.scrollWidth - window.innerWidth')
      print('mobile',name,'overflow',overflow)
      assert overflow <= 3, (name,'horizontal overflow',overflow)
      await mobile.screenshot(path=str(ROOT/'tests'/f'{name}-mobile.png'),full_page=True)
    await check_page(mobile,'index')
    await mobile.click('#menu-btn')
    assert await mobile.locator('#mobile-menu').is_visible()
    assert await mobile.locator('#menu-btn').get_attribute('aria-expanded')=='true'
    print('OK mobile navigation')
    await check_page(page,'index')
    await page.wait_for_timeout(1100)
    assert '70.4%' in await page.locator('.stats-grid').inner_text()
    await page.screenshot(path=str(ROOT/'tests'/'homepage-preview.png'),full_page=False)
    await browser.close()
    print('ALL SMOKE TESTS PASSED')

if __name__ == '__main__':
    asyncio.run(main())
