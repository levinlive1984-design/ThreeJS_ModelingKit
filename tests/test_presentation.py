# 選用腳本，只適用內建範例「木製桌子」；其他模型請用 node tests/browser-qa.cjs
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, re, json
base=Path(__file__).resolve().parents[1]
mock=os.environ.get('KIT_LOGIC_ONLY')=='1'
qa=base/'qa'/('presentation-logic' if mock else 'presentation-webgl');qa.mkdir(parents=True,exist_ok=True)
checks=[]
def check(name, ok):
    assert ok,name
    checks.append(name)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1703,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    if mock:
        html=(base/'index.html').read_text();scripts=re.findall(r'<script src="([^"]+)"></script>',html);html=re.sub(r'<script src="[^"]+"></script>','',html);html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(base/m[1]).read_text()+'</style>',html);page.set_content(html)
        for src in scripts:
            page.add_script_tag(content=(base/src).read_text())
            if src=='vendor/three.min.js':page.add_script_tag(content='THREE.WebGLRenderer=class{constructor({canvas}){this.canvas=canvas;this.capabilities={isWebGL2:false};this.info={render:{triangles:0}};this.shadowMap={enabled:false}}setClearColor(v){this.clearColor=new THREE.Color(v)}getClearColor(c){return c.copy(this.clearColor)}setPixelRatio(){}setSize(w,h){this.canvas.width=w;this.canvas.height=h;}render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}}')
    else:page.goto(os.environ.get('KIT_URL',(base/'index.html').as_uri()))
    page.wait_for_function('window.ModelingKit',timeout=3000);assert page.evaluate('ModelingKit.getState().modelId')=='table','此腳本只適用內建範例桌子，其他模型請用 node tests/browser-qa.cjs';
    state=lambda:page.evaluate('ModelingKit.getState()')
    viewer=lambda:page.evaluate('ModelingKit.getDiagnostics().viewer')
    projected=lambda:page.evaluate("ModelingKit.projectPart('fl')")
    visible=lambda s:page.locator(s).is_visible()
    if not mock:check('real WebGL triangles',page.evaluate('ModelingKit.getDiagnostics().triangles')>0)
    check('presentation toggle exists',page.locator('#presentation').count()==1)
    page.locator('#tree [data-part=fl]').click();page.locator('#partparams input[type=number]').first.fill('0.25');page.locator('#partparams input[type=number]').first.press('Enter');page.locator('#wire').click();page.locator('#overlayBtn').click();page.wait_for_timeout(100)
    before=state();selected=page.evaluate('ModelingKit.getSelected()'); initial_rect=page.locator('#gl').bounding_box();page.screenshot(path=str(qa/'edit-before.png'))
    page.locator('#presentation').click();page.wait_for_timeout(150)
    check('editor chrome hidden',all(not visible(s) for s in ['header','nav','aside','footer','#viewlabel','#gizmo','#overlay']))
    check('presentation toggle stays visible',visible('#presentation') and page.locator('#presentation').get_attribute('aria-pressed')=='true')
    check('selection box hidden',not viewer()['selectionBoxVisible']);check('plain and solid preview',viewer()['plain'] and not page.evaluate("ModelingKit.getObject('fl').material.wireframe"))
    check('unchanged state and selection',state()==before and page.evaluate('ModelingKit.getSelected()')==selected)
    check('viewport fills window',page.locator('#gl').bounding_box()=={'x':0,'y':0,'width':1703,'height':844})
    page.screenshot(path=str(qa/'presentation-desktop.png'))
    page.mouse.click(*projected());page.keyboard.press('Escape');page.keyboard.press('Control+z');check('no accidental selection or undo',state()==before and page.evaluate('ModelingKit.getSelected()')==selected)
    p=projected();page.locator('#spin').click();page.wait_for_timeout(600);check('rotation in presentation',projected()!=p and state()==before);page.locator('#spin').click()
    p=projected();page.mouse.move(600,360);page.mouse.down();page.mouse.move(690,390,steps=5);page.mouse.up();page.wait_for_timeout(120);check('drag orbit works',projected()!=p and state()==before)
    p=projected();page.mouse.wheel(0,-150);page.wait_for_timeout(120);check('wheel zoom works',projected()!=p and state()==before)
    for w,h in [(390,844),(844,390),(1703,844)]:
        page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(120)
        check(f'full viewport {w}x{h}',page.locator('#gl').bounding_box()=={'x':0,'y':0,'width':w,'height':h})
        for s in ['#presentation','#spin','#plain','#home','#shot']:
            r=page.locator(s).bounding_box();check(f'{s} fits {w}x{h}',r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=w and r['y']+r['height']<=h)
        check(f'no document scroll {w}x{h}',page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight'))
        page.screenshot(path=str(qa/f'presentation-{w}x{h}.png'))
    page.locator('#presentation').click();page.wait_for_timeout(150)
    check('editor chrome restored',all(visible(s) for s in ['header','nav','aside','footer','#viewlabel','#gizmo','#overlay']))
    check('editor settings restored',not viewer()['plain'] and page.evaluate("ModelingKit.getObject('fl').material.wireframe") and state()==before and page.evaluate('ModelingKit.getSelected()')==selected)
    check('editor viewport restored',page.locator('#gl').bounding_box()==initial_rect);check('selection box restored',viewer()['selectionBoxVisible']);page.locator('#undo').click();check('undo remains available',state()!=before);page.locator('#redo').click();check('redo remains available',state()==before)
    page.screenshot(path=str(qa/'edit-restored.png'))
    page.locator('#wire').click();page.locator('#plain').click();page.locator('#overlayBtn').click();page.locator('#presentation').click();page.locator('#plain').click();page.locator('#presentation').click();check('prior plain setting restored',viewer()['plain'] and not page.evaluate("ModelingKit.getObject('fl').material.wireframe"))
    check('no JS errors',not errors);browser.close()
(qa/'report.json').write_text(json.dumps({'checks':checks,'errors':errors,'environment':'Chromium UI and real Three.js geometry with renderer substitute; NOT WebGL' if mock else 'Chromium actual WebGL'},ensure_ascii=False,indent=2))
print(f'{len(checks)} PASS',checks)
