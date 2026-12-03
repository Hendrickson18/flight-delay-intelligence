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
   await page.fill('#f-date','2026-12-25')
   assert await page.locator('input[type=time],.time-dialog').count()==0
   for id,h,m,period,canonical in [('f-dep','7','5','AM','07:05'),('f-arr','8','2','PM','20:02')]:
    await page.fill('#'+id+'-hour',h);await page.fill('#'+id+'-minute',m);await page.click(f'#{id}-editor [data-period="{period}"]')
    assert await page.locator('#'+id).input_value()==canonical
   await page.fill('#f-dep-hour','12');await page.click('#f-dep-editor [data-period="AM"]');assert await page.locator('#f-dep').input_value()=='00:05'
   await page.click('#f-dep-editor [data-period="PM"]');assert await page.locator('#f-dep').input_value()=='12:05'
   for m in range(60):
    await page.fill('#f-dep-minute',f'{m:02d}');assert await page.locator('#f-dep').input_value()==f'12:{m:02d}'
   await page.press('#f-dep-minute','ArrowUp');assert await page.locator('#f-dep').input_value()=='12:00'
   await page.click('#f-dep-editor [data-unit="minute"][data-step="-1"]');assert await page.locator('#f-dep').input_value()=='12:59'
   await page.fill('#f-dep-minute','60');await page.locator('#advanced-predict').evaluate('(el)=>el.click()');assert await page.locator('#flight-response').get_attribute('data-status')=='error'
   await page.fill('#f-dep-hour','13');await page.fill('#f-dep-minute','05');await page.locator('#advanced-predict').evaluate('(el)=>el.click()');assert await page.locator('#flight-response').get_attribute('data-status')=='error'
   await page.fill('#f-dep-hour','07');await page.click('#f-dep-editor [data-period="AM"]');await page.locator('#advanced-predict').evaluate('(el)=>el.click()')
   assert await page.locator('#flight-response').get_attribute('data-status')=='advanced-predicted'
   text=await page.locator('#flight-response').inner_text();assert 'Experimental' in text and 'historical-leg' in text
   print(width,text,flush=True)
   await page.select_option('#flight-mode','historical');assert await page.locator('#f-to').input_value()==''
   assert await page.evaluate('document.documentElement.scrollWidth-innerWidth')<=3
   if width==390:
    dep=await page.locator('#f-dep-editor').bounding_box();arr=await page.locator('#f-arr-editor').bounding_box();assert dep['width']>250 and arr['y']>dep['y']+dep['height']-1
   assert not errors,errors
   await page.set_content(inline_page('predict').replace(ADV_DATA,'window.FDI_ADVANCED_RF=null;'),wait_until='load');assert not await page.evaluate('Boolean(FDI_ADVANCED.readyModel())')
   await page.locator('[data-flight-example="0"]').evaluate('(el)=>el.click()');await page.locator('#advanced-predict').evaluate('(el)=>el.click()');assert 'Advanced ML model not connected' in await page.locator('#flight-response').inner_text()
   await page.close()
  await browser.close()
 print('PASS V10 desktop/mobile, examples, unsupported custom input, dependent controls, fail closed')
if __name__=='__main__':asyncio.run(main())
