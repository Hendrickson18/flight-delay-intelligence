"""V10 desktop/mobile UI and real model export regression."""
import asyncio
from playwright.async_api import async_playwright
from smoke import inline_page, ADV_DATA
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-gpu'])
  for width in (1440,390):
   page=await browser.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   await page.set_content(inline_page('predict'),wait_until='load')
   assert await page.evaluate('FDI_ADVANCED.readyModel().parity.length')==160
   assert await page.locator('#v2-predict,[data-example-origin]').count()==0
   assert await page.locator('[data-flight-example]').count()==10
   assert await page.locator('#f-to').is_disabled()
   await page.select_option('#f-from','ABR')
   assert not await page.locator('#f-to option[value="ACK"]').count()
   examples=await page.evaluate('FDI_ADVANCED.readyModel().examples');outcomes=set()
   for i,r in enumerate(examples):
    await page.locator(f'[data-flight-example="{i}"]').evaluate('(el)=>el.click()')
    assert [await page.locator('#'+x).input_value() for x in ['f-from','f-to','f-airline','f-date','f-dep','f-arr']]==[r[k] for k in ['origin','destination','airline','date','departure','arrival']]
    await page.locator('#advanced-predict').evaluate('(el)=>el.click()')
    expected=await page.evaluate('(r)=>FDI_ADVANCED.predict(FDI_ADVANCED.readyModel(),r)',r)
    text=await page.locator('#flight-response').inner_text();assert f'{expected["score"]:.4f}' in text
    assert ('as DELAYED' if expected['delayed'] else 'as NOT DELAYED') in text;outcomes.add(expected['delayed'])
   assert outcomes=={True,False}
   await page.select_option('#flight-mode','custom');await page.select_option('#f-from','ABR');await page.select_option('#f-to','ACK');await page.select_option('#f-airline','NK')
   await page.fill('#f-date','2026-12-25');await page.fill('#f-dep','07:05');await page.fill('#f-arr','20:02');await page.locator('#advanced-predict').evaluate('(el)=>el.click()')
   assert await page.locator('#flight-response').get_attribute('data-status')=='advanced-predicted'
   text=await page.locator('#flight-response').inner_text();assert 'Experimental' in text and 'historical-leg' in text
   print(width,text,flush=True)
   await page.select_option('#flight-mode','historical');assert await page.locator('#f-to').input_value()==''
   assert await page.evaluate('document.documentElement.scrollWidth-innerWidth')<=3
   assert not errors,errors
   await page.set_content(inline_page('predict').replace(ADV_DATA,'window.FDI_ADVANCED_RF=null;'),wait_until='load');assert not await page.evaluate('Boolean(FDI_ADVANCED.readyModel())')
   await page.locator('[data-flight-example="0"]').evaluate('(el)=>el.click()');await page.locator('#advanced-predict').evaluate('(el)=>el.click()');assert 'Advanced ML model not connected' in await page.locator('#flight-response').inner_text()
   await page.close()
  await browser.close()
 print('PASS V10 desktop/mobile, examples, unsupported custom input, dependent controls, fail closed')
if __name__=='__main__':asyncio.run(main())
