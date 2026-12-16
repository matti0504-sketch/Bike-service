"""Run the C-R.3 candidate entirely from disk in an ephemeral context."""
import json
import mimetypes
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
public = Path(os.environ.get("CR_BUILD",root / "public")).resolve()
fixture = (root / "../../recovery/dev-01b/stage-b/przykladowy-garaz.json").read_text()
origin = "http://127.0.0.1:8765/"
policy = ("default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; "
          "style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'none'; "
          "form-action 'none'; object-src 'none'; frame-src 'none'")


def serve(route):
    req = route.request
    if not req.url.startswith(origin) or req.method != "GET":
        return route.abort()
    path = (public / (urlsplit(req.url).path[1:] or "index.html")).resolve()
    if not path.is_relative_to(public) or not path.is_file():
        return route.abort()
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    route.fulfill(path=path, content_type=mime, headers={"Content-Security-Policy": policy})


interactive = "--interactive" in sys.argv
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
        headless=not interactive,
        args=["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"])
    for width in ([390] if interactive else [390, 320]):
        ctx = browser.new_context(offline=True, service_workers="block", locale="pl-PL",
                                  timezone_id="Europe/Warsaw", viewport={"width": width, "height": 844})
        ctx.route("**/*", serve)
        ctx.add_init_script("if (!localStorage.getItem('bikeservice_public_v1')) "
                            "localStorage.setItem('bikeservice_public_v1'," + json.dumps(fixture) + ");")
        errors = []
        page = ctx.new_page()
        page.on("pageerror", lambda _: errors.append(True))
        page.goto(origin)
        page.locator("body[data-service-core=ready]").wait_for(timeout=15000)
        if page.evaluate("navigator.onLine"):
            raise RuntimeError("offline mode required")
        page.get_by_text("Ridge Enduro").first.wait_for(state="attached")
        page.locator('[data-view="service"]').click()
        page.wait_for_timeout(300)
        if errors:
            raise RuntimeError(f"page errors: {len(errors)}")
        print(f"{width}px offline, Service Core ready, fixture loaded, service clicked, 0 page errors")
        if interactive:
            input("Enter kończy sesję lokalną. ")
        ctx.close()
    browser.close()
