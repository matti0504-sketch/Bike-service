"""Run against the Python HTTP server using Playwright and installed Chromium."""
import os
import re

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
DRIVE_CLEANING = "Wyłącz wspomaganie, jeśli rower jest elektryczny. Czyść napęd bez myjki ciśnieniowej i bez obracania napędu silnikiem."
MOTOR_PROHIBITION = {
    "pl-PL": "bez obracania napędu silnikiem",
    "en-GB": "do not use the motor to turn the drivetrain",
    "de-DE": "drehen Sie den Antrieb nicht mit dem Motor",
    "fr-FR": "ne faites pas tourner la transmission avec le moteur",
    "it-IT": "non azionare la trasmissione con il motore",
    "es-ES": "ni accione la transmisión con el motor",
    "cs-CZ": "bez roztáčení motorem",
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
    for position, key in [("first", "garageRideTime"), ("last", "garageDistance")]:
        tile_value = page.locator(f".bike-tab-meta span:{position}-child").first
        expected = page.evaluate("key => window.bsI18n.text(key)", key)
        actual = tile_value.evaluate("node => getComputedStyle(node, '::before').content.slice(1, -1)")
        assert actual == expected, (locale, key, actual)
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
    cleaner = page.evaluate("lang => window.bsI18nText('guide_062', lang)", lang)
    expect(page.locator("#guideDetails")).to_contain_text(cleaner)
    assert "RockShox Suspension Cleaner" in cleaner
    warning = page.evaluate("lang => window.bsI18nText('guide_077', lang)", lang)
    expect(page.locator("#guideDetails")).to_contain_text(warning)
    model_check = page.evaluate("window.bsI18n.text('legacyZebModelCheck')")
    expect(page.locator("#guideDetails")).to_contain_text(model_check)
    expect(page.locator('#guideManual a[href="https://trailhead.rockshox.com/"]')).to_be_visible()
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
    expect(page.locator("#moreModal").get_by_text("133.0", exact=True)).to_be_visible()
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


def add_equipped_bike(page, name, models, electric=False):
    page.locator("#addBikeBtn").click()
    page.locator("#editBikeName").fill(name)
    page.locator("#editElectric").set_checked(electric)
    page.locator("#eq_shock").select_option("Powietrzny")
    page.locator("#eq_post").select_option("Regulowana")
    for component, model in models.items():
        brand = page.locator(f"#brand_{component}")
        if brand.count():
            brand.select_option("__other")
        page.locator(f"#model_{component}").fill(model)
    page.locator('#bikeModalForm button[type="submit"]').click()
    expect(page.locator("#bikeModal")).to_be_hidden()


def check_guide(page, service, phrases, link=None):
    trigger = page.locator(f'[data-instruction="cfg-{service}"]')
    trigger.click()
    expect(page.locator("#guideModal")).to_be_visible()
    for section, source in phrases:
        translated = page.evaluate("source => window.bsText(source)", source)
        if page.locator("html").get_attribute("lang") != "pl":
            assert translated != source, f"Missing translation for {service}: {source}"
        expect(page.locator(f"#guide{section}")).to_contain_text(translated)
    if link:
        expect(page.locator(f'#guideManual a[href="{link}"]').first).to_be_visible()
    if page.locator("html").get_attribute("lang") == "en":
        content = page.locator("#guideModal").inner_text()
        untranslated = [line for line in content.splitlines() if re.search(r"[ąćęłńóśźż]", line, re.I)]
        assert not untranslated, f"Polish text in English {service}: {untranslated}"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), service
    page.locator("#closeGuideModal").click()


def expect_service_intervals(page, expected):
    stored = page.evaluate("""() => {
        const data = JSON.parse(localStorage.getItem('bikeservice_public_v1'));
        const bike = data.bikes[data.activeBike];
        return Object.fromEntries(bike.services.map(service => [service.id, service.hours]));
    }""")
    assert {service: stored.get(service) for service in expected} == expected


def check_model_guides(browser, locale):
    with browser.new_context(
        locale=locale, viewport={"width": 390, "height": 850},
        is_mobile=True, has_touch=True,
    ) as context:
        page = context.new_page()
        page.goto(URL, wait_until="domcontentloaded")
        add_equipped_bike(page, "FOX e-MTB", {
            "fork": "FOX 36 2024",
            "shock": "RockShox Super Deluxe 2023",
            "drive": "Shimano XT Di2",
            "brake": "SRAM Maven",
            "post": "FOX Transfer Neo 2025",
            "motor": "Bosch Performance Line CX",
            "battery": "Bosch PowerTube 625",
        }, electric=True)
        expect_service_intervals(page, {"cfg-fork-full": 125, "cfg-shock-small": 50})
        view(page, "service")
        check_guide(page, "fork-full", [
            ("Steps", "Potwierdź skok, typ sprężyny i tłumika w tabeli FOX 2024."),
            ("Manual", "Wymiana uszczelek kurzowych"),
        ], "https://tech.ridefox.com/bike/service-procedures/2961/2024-bath-oil-volume-chart")
        check_guide(page, "shock-small", [
            ("Details", "RockShox Dynamic Seal Grease do uszczelnień tłoka powietrznego."),
        ], "https://www.sram.com/globalassets/document-hierarchy/service-manuals/rockshox/rear-suspension/2023-super-deluxe-service-manual.pdf")
        check_guide(page, "drive", [
            ("Steps", DRIVE_CLEANING),
            ("Steps", "Użyj przymiaru Shimano TL-CN42 (Y12160000). Wymień łańcuch, gdy przymiar wskazuje zużycie; nie przyjmuj uniwersalnego progu procentowego."),
            ("Manual", "Shimano — oficjalna baza instrukcji"),
        ], "https://si.shimano.com/")
        expect(page.locator("#guideSteps li").first).to_contain_text(MOTOR_PROHIBITION[locale])
        check_guide(page, "brake", [
            ("Details", "Level, Guide, G2 i Code: sprawdź generację i wymagany płyn DOT. Maven i DB8: olej mineralny wskazany przez SRAM. Nigdy nie mieszaj DOT i oleju mineralnego."),
            ("Steps", "Po pracach sprawdź szczelność i skuteczność obu hamulców w bezpiecznych warunkach; nowe klocki dotrzyj zgodnie z instrukcją."),
        ], "https://www.sram.com/en/service")
        check_guide(page, "post", [
            ("Steps", "Dla standardowego Neo 2025–2027 sprawdzaj także licznik uruchomień w FOX BIKE APP: smarowanie po 1000, pełny serwis fabryczny po 8000. BikeService odlicza tylko godziny. Wersja E-Optimized wymaga osobnej dokumentacji."),
        ], "https://tech.ridefox.com/bike/owners-manuals/3029/2025-2026-transfer-neo-seatpost-owner%27s-guide")
        check_guide(page, "motor", [
            ("Steps", "Oczyść obudowę miękką wilgotną ściereczką. Nie używaj myjki ciśnieniowej."),
        ], "https://www.bosch-ebike.com/")
        check_guide(page, "battery", [
            ("Steps", "Wyłącz rower i odłącz ładowarkę. Wyjmij baterię tylko wtedy, gdy przewiduje to instrukcja producenta."),
        ], "https://www.bosch-ebike.com/")

        view(page, "garage")
        add_equipped_bike(page, "RockShox MTB", {
            "fork": "RockShox ZEB 2025",
            "shock": "FOX FLOAT X 2025",
            "drive": "SRAM Eagle Transmission",
            "brake": "Shimano Deore",
            "post": "OneUp V3",
        })
        expect_service_intervals(page, {"cfg-fork-small": 50, "cfg-shock-full": 125, "cfg-post-full": 250})
        view(page, "service")
        check_guide(page, "fork-small", [
            ("Meta", "RockShox ZEB / Lyrik / Pike — serwis dolnych goleni 50 h"),
            ("Details", "Numer zestawu niezweryfikowany — dobierz po kodzie modelu i numerze seryjnym w katalogu SRAM."),
        ], "https://www.sram.com/globalassets/document-hierarchy/service-manuals/rockshox/front-suspension/2023-zeb-lyrik-pike-service-manual.pdf")
        check_guide(page, "shock-full", [
            ("Steps", "Rozróżnij starszą i nowszą generację FLOAT X."),
        ], "https://tech.ridefox.com/bike/list/service-procedures")
        check_guide(page, "drive", [
            ("Steps", "Zalecenie SRAM: wymień łańcuch przy wydłużeniu 0,8%, zmierzonym zatwierdzonym przymiarem, np. Park Tool CC-4."),
            ("Manual", "SRAM — instrukcja Transmission (PL)"),
        ], "https://docs.sram.com/pl-PL/publications/5jblJ4SRpeHwjcuWG1vPy4")
        check_guide(page, "post-full", [
            ("Steps", "Rozróżnij V2 i V3; zestawy i procedury nie są uniwersalne."),
        ], "https://www.oneupcomponents.com/blogs/v3-dropper-post-service-install/v3-dropper-full-rebuild-instructions")
        expect(page.locator('[data-instruction="cfg-motor"]')).to_have_count(0)
        expect(page.locator('[data-instruction="cfg-battery"]')).to_have_count(0)

        view(page, "garage")
        add_equipped_bike(page, "Marzocchi MTB", {
            "fork": "Marzocchi Super Z 2025",
            "shock": "Marzocchi Bomber Air 2024",
        })
        expect_service_intervals(page, {"cfg-fork-full": 125, "cfg-shock-full": 125})
        view(page, "service")
        check_guide(page, "shock-full", [
            ("Steps", "Pełny serwis obejmuje także tłumik i sprężynę zgodnie z dokumentacją; zleć specjaliście, jeśli nie masz wyposażenia."),
        ], "https://tech.ridefox.com/bike/parts-drawings/2805/bomber-air")
        print(f"PASS model guides · {locale} · 390px", flush=True)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        with playwright.chromium.launch(executable_path=CHROMIUM) as browser:
            for locale, garage in LOCALES.items():
                for width in (320, 390, 1280):
                    check_screens(browser, locale, garage, width)
                check_model_guides(browser, locale)
