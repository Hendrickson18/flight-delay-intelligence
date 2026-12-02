"""Regression checks for Modification 8 map layout and single airport selectors."""
import asyncio
from playwright.async_api import async_playwright
from smoke import inline_page

async def geometry(page):
    return await page.locator('.map-viewport').evaluate('''el=>{
        const v=el.getBoundingClientRect(),s=el.querySelector('svg.us-map').getBoundingClientRect();
        return {x:el.scrollLeft,y:el.scrollTop,mx:el.scrollWidth-el.clientWidth,my:el.scrollHeight-el.clientHeight,
        dx:s.left+s.width/2-v.left-el.clientWidth/2,dy:s.top+s.height/2-v.top-el.clientHeight/2};
    }''')

async def assert_fit(page):
    g=await geometry(page)
    assert g['mx']<=1 and g['my']<=1 and abs(g['dx'])<=1 and abs(g['dy'])<=1, g

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        for width,height in [(1920,1080),(1440,900),(900,900),(390,844)]:
            page=await browser.new_page(viewport={'width':width,'height':height})
            # Deterministic offline data; online coordinate enrichment is not required for layout.
            await page.route('https://**/*',lambda route:route.abort())
            errors=[]
            page.on('pageerror',lambda error: errors.append(str(error)))
            await page.set_content(inline_page('explore'),wait_until='load')
            await assert_fit(page)
            assert await page.locator('#airport-picker option').count()==363
            assert await page.locator('#airport-search').count()==0
            await page.select_option('#airport-picker','JFK')
            await assert_fit(page)
            await page.locator('[data-map-zoom="in"]').click()
            g=await geometry(page)
            assert abs(g['x']-g['mx']/2)<=1 and abs(g['y']-g['my']/2)<=1, g
            for _ in range(5):
                await page.locator('[data-map-zoom="in"]').click()
            # Select a marker using a real pointer click after scrolling it into view.
            marker=page.locator('[data-pick-airport="DEN"] circle')
            await marker.scroll_into_view_if_needed()
            before=await geometry(page)
            await marker.click()
            after=await geometry(page)
            assert abs(before['x']-after['x'])<=1 and abs(before['y']-after['y'])<=1,(before,after)
            assert await page.locator('#airport-picker').input_value()=='DEN'
            # Explicitly pan away from center; dropdown and route-mode changes preserve it.
            await page.locator('.map-viewport').evaluate('(el)=>{el.scrollLeft=(el.scrollWidth-el.clientWidth)*.8;el.scrollTop=(el.scrollHeight-el.clientHeight)*.2;}')
            before=await geometry(page)
            await page.select_option('#airport-picker','LAX')
            after=await geometry(page)
            assert abs(before['x']-after['x'])<=1 and abs(before['y']-after['y'])<=1,(before,after)
            await page.locator('[data-map-tab="route"]').click()
            assert await page.locator('#route-from option').count()==363
            assert await page.locator('#route-to option').count()==363
            assert await page.locator('#route-search-from,#route-search-to').count()==0
            await page.select_option('#route-from','BUF')
            await page.select_option('#route-to','JFK')
            after=await geometry(page)
            assert abs(before['x']-after['x'])<=1 and abs(before['y']-after['y'])<=1,(before,after)
            await page.locator('[data-map-zoom="out"]').click()
            await page.locator('[data-map-zoom="reset"]').click()
            await assert_fit(page)
            await page.set_content(inline_page('predict'),wait_until='load')
            expected=await page.evaluate('''()=>[...new Set([...window.FDI_ROUTE_DATE_V2.airportCodes,...Array.from(document.querySelectorAll('[data-example-origin]')).flatMap(e=>[e.dataset.exampleOrigin,e.dataset.exampleDest])])].sort()''')
            for selector in ['#f-from','#f-to']:
                actual=await page.locator(selector+' option').evaluate_all('(els)=>els.map(el=>el.value)')
                assert actual==['',*expected], (len(actual),len(expected))
            assert await page.locator('#f-from-search,#f-to-search').count()==0
            assert not errors,errors
            print(f'PASS {width}x{height}: fit, zoom, marker click, pan preservation, route controls, reset and predictor dropdowns')
            await page.close()
        await browser.close()

if __name__=='__main__':
    asyncio.run(main())
