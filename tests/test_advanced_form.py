"""V9 form, historical samples, fail-closed advanced mode, and portable scorer fixture.
The synthetic fixture tests code behavior only; it is not a trained flight model.
"""
import asyncio, json
from playwright.async_api import async_playwright
from smoke import ADV_DATA, inline_page

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-gpu'])
        for width in (1440,390):
            page=await browser.new_page(viewport={'width':width,'height':900})
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            await page.set_content(inline_page('predict'),wait_until='load')
            assert await page.evaluate('Boolean(FDI_ADVANCED.readyModel())')
            assert await page.evaluate('FDI_ADVANCED.readyModel().parity.length')==160
            assert await page.evaluate('Object.keys(FDI_ADVANCED.readyModel().support).length')==15916
            assert await page.locator('[data-flight-example]').count()==10
            examples=await page.evaluate('FDI_ADVANCED.readyModel().examples')
            outcomes=set()
            for i,r in enumerate(examples):
                await page.click(f'[data-flight-example="{i}"]')
                assert [await page.locator('#'+x).input_value() for x in ['f-from','f-to','f-airline','f-date','f-dep','f-arr']]==[r[k] for k in ['origin','destination','airline','date','departure','arrival']]
                await page.click('#advanced-predict')
                assert await page.locator('#flight-response').get_attribute('data-status')=='advanced-predicted'
                expected=await page.evaluate('(r)=>FDI_ADVANCED.predict(FDI_ADVANCED.readyModel(),r)',r)
                text=await page.locator('#flight-response').inner_text()
                assert f'{expected["score"]:.4f}' in text
                assert ('as DELAYED' if expected['delayed'] else 'as NOT DELAYED') in text
                outcomes.add(expected['delayed'])
            assert outcomes=={True,False}
            assert await page.evaluate('document.documentElement.scrollWidth-innerWidth')<=3
            await page.set_content(inline_page('predict').replace(ADV_DATA,'window.FDI_ADVANCED_RF=null;'),wait_until='load')
            assert await page.locator('#flight-form input, #flight-form select').count()==6
            assert await page.locator('#flight-form select').count()==3
            assert await page.locator('[data-flight-example]').count()==5
            await page.click('#advanced-predict');assert 'Complete all six fields' in await page.locator('#flight-response').inner_text()
            ids=['f-from','f-to','f-airline','f-date','f-dep','f-arr']
            expected=[['FAT','SLC','OO','2025-09-08','17:15','19:54'],['TVC','DTW','OO','2025-09-08','18:40','19:50'],['LAX','AUS','OO','2025-09-08','18:52','23:55'],['COS','IAH','OO','2025-09-08','07:40','11:08'],['ORD','LNK','OO','2025-09-08','12:45','14:38']]
            for i,row in enumerate(expected):
                await page.click(f'[data-flight-example="{i}"]')
                assert [await page.locator('#'+x).input_value() for x in ids]==row
                await page.click('#advanced-predict');assert 'Advanced ML model not connected' in await page.locator('#flight-response').inner_text()
            await page.click('[data-example-origin="JFK"][data-example-dest="LAX"]')
            assert all([not await page.locator('#'+x).input_value() for x in ('f-airline','f-dep','f-arr')])
            await page.click('#v2-predict');assert await page.locator('#flight-response').get_attribute('data-status')=='predicted'
            await page.select_option('#f-airline','DL');assert await page.locator('#flight-response').get_attribute('data-status')=='changed'
            assert await page.evaluate('document.documentElement.scrollWidth-innerWidth')<=3
            assert not errors,errors
            assert await page.evaluate('FDI_ADVANCED.readyModel()') is None
            # Fixture: one numerical split uses departure minutes, not real ML predictions.
            outcome=await page.evaluate('''()=>{const model={numFeatures:11,threshold:.2,categories:{OP_UNIQUE_CARRIER:{OO:0},ORIGIN:{FAT:1},DEST:{SLC:2},MONTH:{9:3},DAY_OF_WEEK:{1:4}},support:{'OO|FAT|SLC':[501,100]},trees:[{feature:9,threshold:720,left:{leaf:[9,1]},right:{leaf:[1,9]}}]};const input={origin:'FAT',destination:'SLC',airline:'OO',date:'2025-09-08',departure:'07:00',arrival:'09:00'};const a=FDI_ADVANCED.predict(model,input),b=FDI_ADVANCED.predict(model,{...input,departure:'17:00',arrival:'01:00'});let unsupported=false;try{FDI_ADVANCED.predict(model,{...input,airline:'DL'})}catch(e){unsupported=true}return [a.delayed,b.delayed,unsupported]}''')
            assert outcome==[False,True,True],outcome
            await page.click('[data-flight-example="0"]')
            await page.locator('#flight-form').scroll_into_view_if_needed()
            # No screenshot output is required for the regression test.
            await page.close()
        await browser.close()
    print('PASS: desktop/mobile, 160 reference cases, ten active examples, five fallback examples, V2, validation and synthetic scorer fixture')
if __name__=='__main__':asyncio.run(main())
