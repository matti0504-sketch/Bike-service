"""Run against the Python HTTP server using Playwright and installed Chromium."""
import os

from playwright.sync_api import expect, sync_playwright


URL = os.environ.get("BIKESERVICE_URL", "http://127.0.0.1:3000/")
CHROMIUM = os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium")
LOCALES = {
    "pl-PL": "Garaż",
    "en-GB": "Garage",
    "de-DE": "Garage",
    "fr-FR": "Garage",
    "it-IT": "Garage",
    "es-ES": "Garaje",
    "cs-CZ": "Garáž",
}


def view(page, name):
    navigation = page.locator(f'[data-view="{name}"]')
    navigation.click()
    expect(navigation).to_have_attribute("aria-current", "page")
    if name != "garage":
        expect(page.locator(f"#view-{name}")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name


def add_bike(page, name, electric=False):
    page.locator("#addBikeBtn").click()
    page.locator("#editBikeName").fill(name)
    page.locator("#editElectric").set_checked(electric)
    page.locator('#bikeModalForm button[type="submit"]').click()
    expect(page.locator("#bikeModal")).to_be_hidden()


def add_legacy_fork_service(page):
    page.evaluate("""() => {
        const key = 'bikeservice_public_v1';
        const data = JSON.parse(localStorage.getItem(key));
        const bike = data.bikes[data.activeBike];
        bike.services.unshift({
            id: 'c-zeb-50', name: 'Mały serwis widelca', hours: 50,
            lastHours: bike.hours, lastDate: '2025-01-01', source: 'Producent'
        });
        localStorage.setItem(key, JSON.stringify(data));
    }""")
    page.reload(wait_until="domcontentloaded")


def check_screens(browser, locale, garage, width):
    context = browser.new_context(
        locale=locale, viewport={"width": width, "height": 850},
        is_mobile=width < 600, has_touch=width < 600,
    )
    page = context.new_page()
    errors = []
    native_dialogs = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: (native_dialogs.append(dialog.message), dialog.dismiss()))
    lang = locale.split("-")[0]
    assert page.goto(URL, wait_until="domcontentloaded").status == 200
    expect(page.locator("html")).to_have_attribute("lang", lang)
    expect(page.locator('[data-view="garage"]')).to_have_text(garage)
    expect(page.locator("#emptyGarage")).to_be_visible()

    add_bike(page, "Garaż")
    add_bike(page, "Model $& • Garaż", electric=True)
    add_legacy_fork_service(page)
    expect(page.locator(".bike-tab-name")).to_have_text(["Garaż", "Model $& • Garaż"])
    view(page, "service")
    expect(page.locator("#serviceHeading")).to_contain_text("Model $& • Garaż")
    for selector, key in [
        (".view-nav", "viewNavigation"),
        ("#screenBikeSelect", "chooseBike"),
        ("#serviceFilter", "filterSchedule"),
    ]:
        translated = page.evaluate("id => window.bsI18n.text(id)", key)
        expect(page.locator(selector)).to_have_attribute("aria-label", translated)
    hydraulic = page.evaluate("window.bsText('Hydrauliczne')")
    expect(page.locator('[data-guide="cfg-brake"] .svc-component')).to_have_text(hydraulic)
    expect(page.locator("#screenBikeSelect option").first).to_have_text("Garaż")
    page.locator('[data-instruction="c-zeb-50"]').click()
    expect(page.locator("#guideModal")).to_be_visible()
    expect(page.locator("#guideSteps li").first).to_be_visible()
    procedure = page.evaluate("lang => window.bsI18nText('guide_074', lang)", lang)
    expect(page.locator("#guideSteps")).to_contain_text(procedure)
    assert "30 ml" in procedure and "15 ml" in procedure and "Charger RC" in procedure
    assembly = page.evaluate("lang => window.bsI18nText('guide_072', lang)", lang)
    expect(page.locator("#guideSteps")).to_contain_text(assembly)
    assert "SRAM Butter Grease" in assembly
    warning = page.evaluate("lang => window.bsI18nText('guide_077', lang)", lang)
    expect(page.locator("#guideDetails")).to_contain_text(warning)
    page.locator("#closeGuideModal").click()
    page.locator('[data-done="cfg-drive"]').click()
    expect(page.locator("#serviceModal")).to_be_visible()
    example = page.evaluate("""() => window.bsI18n.text('serviceNoteExample', {
        example: window.bsText('Wymiana łańcucha, regulacja przerzutki')
    })""")
    expect(page.locator("#svcModalNote")).to_have_attribute("placeholder", example)
    page.locator('#serviceModalForm [data-method="Samodzielnie"]').click()
    page.locator('#serviceModalForm button[type="submit"]').click()
    expect(page.locator("#serviceModal")).to_be_hidden()

    view(page, "ride")
    page.locator("#rideKm").fill("10")
    page.locator("#rideHours").fill("1")
    page.locator("#rideNote").fill("Garaż")
    page.locator("#rideType").select_option("Błoto / Mokro")
    ride_type = page.locator("#rideType option:checked").inner_text()
    page.locator('#rideForm button[type="submit"]').click()
    view(page, "history")
    expect(page.locator(".hist-ride .hist-head")).to_contain_text(ride_type)
    page.locator("#historySearch").fill(ride_type)
    expect(page.locator(".hist-ride")).to_be_visible()
    page.locator("#historySearch").clear()
    page.locator("[data-delete-ride]").first.click()
    expect(page.locator("#bikeDialog")).to_be_visible()
    question = page.evaluate("""title => {
        const key = 'bikeservice_public_v1';
        const data = JSON.parse(localStorage.getItem(key));
        const ride = data.bikes[data.activeBike].history.find(item => item.kind === 'ride');
        return window.bsI18n.text('deleteRideQuestion', {title, date: window.bsI18n.date(ride.date)});
    }""", ride_type)
    expect(page.locator("#bikeDialog p")).to_have_text(question)
    page.locator("#bikeDialog .dialogCancel").click()
    expect(page.locator("[data-delete-ride]").first).to_be_visible()

    view(page, "costs")
    expect(page.locator(".cost-kicker")).to_contain_text("Model $& • Garaż")
    page.locator("#extraCostName").fill("Garaż")
    page.locator("#extraCostAmount").fill("100")
    page.locator('#extraCostForm button[type="submit"]').click()
    expect(page.locator("#costSummary .cost-total")).to_contain_text("100")

    page.locator("#moreBtn").click()
    expect(page.locator("#moreModal")).to_be_visible()
    expect(page.locator("#bsLanguage")).to_have_attribute(
        "aria-label", page.evaluate("window.bsText('Język')")
    )
    expect(page.locator("#bsLanguage")).to_have_value("auto")
    state = page.evaluate("localStorage.getItem('bikeservice_public_v1')")
    next_lang = "cs" if lang != "cs" else "pl"
    page.locator("#bsLanguage").select_option(next_lang)
    expect(page.locator("html")).to_have_attribute("lang", next_lang)
    assert page.evaluate("localStorage.getItem('bikeservice_public_v1')") == state
    page.locator("#moreBtn").click()
    expect(page.locator("#bsLanguage")).to_have_value(next_lang)
    page.locator("#bsLanguage").select_option("auto")
    expect(page.locator("html")).to_have_attribute("lang", lang)
    assert not errors, errors
    assert not native_dialogs, native_dialogs
    assert page.evaluate("window.bsI18nCheck().length") == 0
    context.close()
    print(f"PASS {locale} · {width}px", flush=True)


with sync_playwright() as playwright:
    with playwright.chromium.launch(executable_path=CHROMIUM) as browser:
        for locale, garage in LOCALES.items():
            for width in (320, 390, 1280):
                check_screens(browser, locale, garage, width)
