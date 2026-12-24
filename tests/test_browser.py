# 選用腳本，只適用內建範例「木製桌子」；其他模型請用 node tests/browser-qa.cjs
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, struct, os, re
base=Path(__file__).resolve().parents[1]; mock=os.environ.get('KIT_LOGIC_ONLY')=='1'; qa=base/'qa'/('logic-only' if mock else 'browser'); qa.mkdir(parents=True,exist_ok=True)
results=[]
def check(n,condition):
    assert condition,n
    results.append(n)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1366,'height':640},accept_downloads=True); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
    url=os.environ.get('KIT_URL',(base/'index.html').as_uri())
    if mock:
        html=(base/'index.html').read_text(); scripts=re.findall(r'<script src="([^"]+)"></script>',html); html=re.sub(r'<script src="[^"]+"></script>','',html);html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (base/m[1]).read_text()+'</style>',html);page.set_content(html)
        for src in scripts:
            page.add_script_tag(content=(base/src).read_text())
            if src=='vendor/three.min.js':page.add_script_tag(content='THREE.WebGLRenderer=class{constructor({canvas}){this.canvas=canvas;this.capabilities={isWebGL2:false};this.info={render:{triangles:0}};this.shadowMap={enabled:false}}setClearColor(v){this.clearColor=new THREE.Color(v)}getClearColor(c){return c.copy(this.clearColor)}setPixelRatio(){}setSize(w,h){this.canvas.width=w;this.canvas.height=h;}render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}}')
    else:page.goto(url)
    page.wait_for_function('window.ModelingKit');assert page.evaluate('ModelingKit.getState().modelId')=='table','此腳本只適用內建範例桌子，其他模型請用 node tests/browser-qa.cjs';page.wait_for_timeout(300)
    if not mock:check('real WebGL triangles',page.evaluate('ModelingKit.getDiagnostics().triangles')>0)
    diag=page.evaluate('ModelingKit.getDiagnostics()');page.screenshot(path=str(qa/'01-table.png'))
    # New viewer controls are independent of model data and wireframe.
    initial=page.evaluate('ModelingKit.getState()')
    check('new buttons default off',page.locator('#spin').count()==1 and page.locator('#plain').count()==1 and page.locator('#spin').get_attribute('aria-pressed')=='false' and page.locator('#plain').get_attribute('aria-pressed')=='false')
    def viewer():return page.evaluate('ModelingKit.getDiagnostics().viewer')
    def pos():return page.evaluate("ModelingKit.projectPart('fl')")
    p0=pos();page.locator('#spin').click();page.wait_for_timeout(750);p1=pos()
    check('auto orbit moves camera not model',abs(p1[0]-p0[0])+abs(p1[1]-p0[1])>2 and page.evaluate('ModelingKit.getState()')==initial)
    page.locator('#spin').click();page.wait_for_timeout(120);p2=pos();page.wait_for_timeout(350);check('auto orbit stops',pos()==p2)
    page.locator('#spin').click();page.locator('[data-view=front]').click();page.wait_for_timeout(100);check('fixed view stops spin',not viewer()['autoRotate'] and viewer()['view']=='front')
    page.locator('#spin').click();page.wait_for_timeout(120);check('spin from fixed view enters orbit',viewer()['view']=='orbit')
    canvas=page.locator('#gl').bounding_box();page.mouse.click(canvas['x']+canvas['width']-15,canvas['y']+canvas['height']*.35);check('manual canvas input stops spin',not viewer()['autoRotate'])
    page.locator('#home').click();page.wait_for_timeout(150);p0=pos();page.locator('#plain').click();page.wait_for_timeout(150)
    check('plain hides grid and enables shadow',viewer()['plain'] and not viewer()['gridVisible'] and viewer()['shadowEnabled'] and viewer()['shadowFloorVisible'] and viewer()['lightCastShadow'] and viewer()['clearColor']=='e6e4df')
    check('plain keeps model and camera',pos()==p0 and page.evaluate('ModelingKit.getState()')==initial)
    page.screenshot(path=str(qa/'05-plain.png'))
    page.locator('#spin').click();page.wait_for_timeout(450);check('plain and spin can coexist',viewer()['plain'] and viewer()['autoRotate'] and pos()!=p0);page.locator('#spin').click();page.locator('#home').click();page.wait_for_timeout(100)
    page.locator('#wire').click();check('wire independent of plain',viewer()['plain'] and page.evaluate("ModelingKit.getObject('fl').material.wireframe"));page.locator('#wire').click()
    page.locator('#plain').click();page.wait_for_timeout(100);check('grid restores original scene',not viewer()['plain'] and viewer()['gridVisible'] and not viewer()['shadowEnabled'] and not viewer()['shadowFloorVisible'] and not viewer()['lightCastShadow'] and viewer()['clearColor']=='1d2d3b')
    page.locator('#spin').click();page.locator('#home').click();check('home stops spin',not viewer()['autoRotate']);page.wait_for_timeout(150)
    # select mesh using actual projected pixel and not tree
    xy=page.evaluate("ModelingKit.projectPart('fl')");page.mouse.click(*xy);page.wait_for_timeout(100);check('mesh click selects part',page.evaluate('ModelingKit.getSelected()')=='fl')
    page.screenshot(path=str(qa/'02-selected.png'))
    def state():return page.evaluate('ModelingKit.getState()')
    def part():return next(p for p in state()['parts'] if p['id']=='fl')
    start=part()['position'][0];x=page.locator('#partparams input[type=number]').nth(0);x.fill(str(start+.1));x.press('Enter');check('XYZ numeric change',abs(part()['position'][0]-start-.1)<1e-5)
    page.locator('#partparams button[aria-label="X 增加"]').first.click();check('stepper',abs(part()['position'][0]-start-.11)<1e-5)
    page.locator('#partparams input[type=range]').first.fill('0.2');check('slider sync',abs(part()['position'][0]-.2)<1e-5 and float(x.input_value())==.2)
    page.locator('#undo').click();check('undo',abs(part()['position'][0]-start-.11)<1e-5);page.locator('#redo').click();check('redo',abs(part()['position'][0]-.2)<1e-5)
    page.locator('#tree [data-part=fl]').click();page.wait_for_timeout(100);rect=page.locator('#gizmo rect[data-axis="0"]').bounding_box();page.mouse.move(rect['x']+5,rect['y']+5);page.mouse.down();page.mouse.move(rect['x']+45,rect['y']+5,steps=8);page.mouse.up();check('gizmo move',abs(part()['position'][0]-.2)>.01);page.screenshot(path=str(qa/'03-move.png'))
    page.locator('[data-mode=rotate]').click();page.wait_for_timeout(100);check('rotation rings',page.locator('#gizmo polyline').count()==6);r=page.locator('#partparams input[type=number]').nth(4);r.fill('25');r.press('Enter');check('rotation degrees',part()['rotation'][1]==25)
    page.locator('[data-mode=scale]').click();page.wait_for_timeout(100);old=part()['size'][0];rect=page.locator('#gizmo rect[data-axis="0"]').bounding_box();page.mouse.move(rect['x']+5,rect['y']+5);page.mouse.down();page.mouse.move(rect['x']+27,rect['y']+5,steps=5);page.mouse.up();check('gizmo scale',abs(part()['size'][0]-old)>.001)
    page.locator('[aria-label="顏色 HEX"]').fill('#ff0000');page.locator('[aria-label="顏色 HEX"]').press('Enter');check('color edit',part()['color']=='#ff0000' and page.evaluate("ModelingKit.getObject('fl').material.color.getHexString()")=='ff0000')
    page.locator('#special input[type=number]').first.fill('1.4');page.locator('#special input[type=number]').first.press('Enter');check('custom parameter',state()['values']['length']==1.4 and part()['color']=='#ff0000')
    with page.expect_download() as d:page.locator('#export').click()
    path=qa/'test-layout.json';d.value.save_as(str(path));before=state();page.locator('#resetAll').click();page.locator('#file').set_input_files(str(path));page.wait_for_timeout(150);check('JSON roundtrip',state()==before)
    for k in ['glb','gltf']:
        with page.expect_download() as d:page.locator('#'+k).click()
        target=qa/('test-model.'+k);d.value.save_as(str(target));data=target.read_bytes()
        if k=='glb':
            magic,version,length=struct.unpack_from('<III',data);jlen,jtype=struct.unpack_from('<II',data,12);doc=json.loads(data[20:20+jlen]);check('GLB header and mesh nodes',magic==0x46546c67 and version==2 and length==len(data) and len(doc['meshes'])==5)
        else:doc=json.loads(data);check('GLTF embedded buffers',doc['asset']['version']=='2.0' and doc['buffers'][0]['uri'].startswith('data:'))
    page.locator('#tree [data-part=fl]').click();page.locator('#duplicate').click();check('duplicate',len(state()['parts'])==6);page.locator('#delete').click();check('delete',len(state()['parts'])==5)
    page.locator('#tree input[type=checkbox]').nth(1).check();page.locator('#tree input[type=checkbox]').nth(2).check();page.locator('#group').click();check('group',len([p for p in state()['parts'] if p['parent']])==2)
    page.locator('#models').select_option('fan');page.wait_for_timeout(200);check('second model',state()['modelId']=='fan' and len(state()['parts'])==8);page.screenshot(path=str(qa/'04-fan.png'))
    # independent user photo uploads, not saved to server
    tiny=qa/'01-table.png';page.locator('#photos').set_input_files([str(tiny),str(qa/'04-fan.png')]);page.wait_for_function('ModelingKit.getState().references.length===2');page.locator('#next').click();page.locator('#overlayBtn').click();check('photo upload and overlay',page.locator('#overlay').is_visible());page.locator('#overlayBtn').click()
    for w,h in [(390,844),(844,390),(1280,637)]:
        page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(150);check(f'layout {w}x{h}',page.evaluate('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight && document.querySelector("#gl").clientHeight>50'));
        for button in ['#spin','#plain']:
            r=page.locator(button).bounding_box(); check(f'{button} visible {w}x{h}',r is not None and r['x']>=0 and r['x']+r['width']<=w and r['y']>=0 and r['y']+r['height']<=h)
        page.screenshot(path=str(qa/f'layout-{w}x{h}.png'))
    check('no JS exceptions',not errors);browser.close()
(qa/'report.json').write_text(json.dumps({'checks':results,'diagnostics':diag,'errors':errors,'environment':('Chromium + Playwright with mock renderer; UI/geometry only, NOT WebGL validation' if mock else 'Chromium + Playwright, WebGL; '+url)},ensure_ascii=False,indent=2))
print(json.dumps(results,ensure_ascii=False))
