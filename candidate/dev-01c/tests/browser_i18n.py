from cr_browser import App, launch, sync_playwright

def layout(p,selector,lang,width):
    p.evaluate('''async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      await Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished))}''')
    result=p.eval_on_selector(selector,"""node=>{
      const controls=[...node.querySelectorAll('input,button,select,textarea')].filter(e=>e.offsetWidth);
      return [(node.closest(".modal-box").scrollWidth-node.closest(".modal-box").clientWidth),document.documentElement.scrollWidth-innerWidth,
        controls.filter(e=>{let b=e.getBoundingClientRect();return b.left<0 || b.right>innerWidth+1 ||
        b.height<44}).map(e=>[e.id,e.textContent,e.getBoundingClientRect().toJSON()])];
    }""")
    assert result[0]<=1 and result[1]<=1 and not result[2],(lang,width,selector,result)

with sync_playwright() as pw:
    browser=launch(pw)
    for lang in ['pl','en','de','fr','it','es','cs']:
        app=App(browser,lang,'en-US' if lang=='pl' else 'pl-PL')
        p=app.p
        assert p.evaluate('bsI18n.language')==lang
        assert p.evaluate("""async()=>{const {labels,label}=await import('/service-core/editor-text.mjs');
          return Object.keys(labels).every(k=>labels[k].split('|').length===7 && label(k)?.trim())}""")
        app.migrate()
        p.click('[data-view=service]')
        for button,selector,close in [('done','#serviceModalForm','#cancelServiceModal'),
                                     ('instruction','#scPreview','#closeGuideModal')]:
            p.click(f'[data-{button}=fork]')
            if button=='instruction':
                p.click('#scPreviewTitle')
                p.select_option('#scMetric','km')
                p.select_option('#scKind','add')
                p.fill('#scValue','1.5' if lang=='pl' else '1,5')
            else:
                p.click('[data-method=Samodzielnie]')
            for width in [320,340,360,375,390,412,430]:
                p.set_viewport_size({'width':width,'height':844})
                layout(p,selector,lang,width)
                if width==390 and lang=='pl':
                    p.locator('#crSave' if button=='instruction' else '#crConfirm').scroll_into_view_if_needed()
                    app.shot(button)
            p.click(close)
        app.close()
        print(lang,'2 x 7 layouts PASS')
