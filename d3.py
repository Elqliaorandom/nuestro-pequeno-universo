import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,sel in ((844,390,'#hit-conejo'),(390,844,'#hit-estanque'),(390,844,'#hit-conejo')):
      for k in range(4):
        c=await b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=2); g=await c.new_page(); await g.goto('http://localhost:8123/'); await g.wait_for_function('NU.listo'); await g.keyboard.press('Enter'); await g.wait_for_timeout(300)
        o='conejo' if 'conejo' in sel else 'pesca'
        await g.evaluate(f"(()=>{{const x=NU.{o}.estado().centro[0],s=NU.scene.estado();NU.scene.mover(-99999);NU.scene.mover(x*s.s-innerWidth/2)}})()"); await g.wait_for_timeout(200)
        bx=await g.locator(sel).bounding_box(); x,y=bx['x']+bx['width']/2,bx['y']+bx['height']*(.5 if o=='conejo' else .35)
        el=await g.evaluate(f"(e=>e.id||e.className)(document.elementFromPoint({x},{y}))"); await g.touchscreen.tap(x,y); await g.wait_for_timeout(1300)
        print(w,h,sel,el,(await g.evaluate(f'NU.{o}.estado()')).get('modo' if o=='pesca' else 'estado'),await g.evaluate('NU.frasco.estado().n'),bx)
        await c.close()
    await b.close()
asyncio.run(main())
