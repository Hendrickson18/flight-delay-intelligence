"""Regression for production asset ordering and stale V9 inference scripts."""
from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]

def production_predict(stale=False):
    html=(ROOT/'predict.html').read_text()
    paths=re.findall(r'<script defer src="([^"?]+)\?v=10\.0\.1"></script>',html)
    assert len(paths)==7 and 'assets/js/advanced-rf.js' in paths and paths[-1]=='assets/js/app.js'
    html=re.sub(r'<script defer src="[^"]+"></script>','',html)
    html=html.replace('<link rel="stylesheet" href="assets/css/styles.css?v=10.0.1">','<style>'+(ROOT/'assets/css/styles.css').read_text()+'</style>')
    scripts=[]
    for path in paths:
        scripts.append('<script>'+(ROOT/path).read_text()+'</script>')
        if stale and path.endswith('/advanced-rf.js'):
            scripts.append('<script>window.FDI_ADVANCED={readyModel:FDI_ADVANCED.readyModel,predict:FDI_ADVANCED.predict};</script>')
    return html.replace('</body>',''.join(scripts)+'</body>')

def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
        for width in tuple(map(int,os.environ.get("FDI_TEST_WIDTHS","1440,390").split(","))):
            page=browser.new_page(viewport={'width':width,'height':900}); errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.set_content(production_predict())
            assert page.locator('#f-date').input_value()
            for i,r in enumerate(page.evaluate('FDI_ADVANCED.readyModel().examples')):
                page.select_option('#flight-mode','custom')
                page.locator(f'[data-flight-example="{i}"]').click()
                assert page.locator('#flight-mode').input_value()=='historical'
                assert [page.locator('#'+x).input_value() for x in ['f-from','f-to','f-airline','f-date','f-dep','f-arr']]==[r[k] for k in ['origin','destination','airline','date','departure','arrival']]
                page.locator('#advanced-predict').click()
                expected=page.evaluate('(r)=>FDI_ADVANCED.predict(FDI_ADVANCED.readyModel(),r)',r)
                assert f'{expected["score"]:.4f}' in page.locator('#flight-response').inner_text()
            page.set_content(production_predict(stale=True))
            assert 'Prediction assets need a refresh' in page.locator('#flight-response').inner_text()
            page.locator('[data-flight-example="0"]').click()
            assert page.locator('#f-from').input_value()=='ATL'
            assert page.locator('#f-dep').input_value()=='16:32'
            page.locator('#advanced-predict').click()
            assert 'Prediction assets need a refresh' in page.locator('#flight-response').inner_text()
            assert not errors,errors
            page.close()
            print('PASS production assets and stale-script recovery at',width,flush=True)
        browser.close()
if __name__=='__main__':main()
