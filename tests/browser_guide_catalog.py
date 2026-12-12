"""Audit generated instructions for model variants in every supported language."""
import re

from playwright.sync_api import sync_playwright

from browser_i18n import CHROMIUM, LOCALES, URL, add_bike
from check_translations import POLISH_CHARACTERS

STARTUP = "      setInterval(() => { if (!document.hidden) checkServiceReminders(); }, 60000);"

# Expose internals only in the intercepted test response. The regular browser
# suite independently tests the production HTML through the garage and service UI.
GUIDE_PROBE = """
window.auditGuideCatalog = () => {
    const base = structuredClone(activeBike());
    const battery = {Bosch: 'PowerTube 625', Shimano: 'BT-E8036', Other: 'Unknown'};
    const variants = {
        fork: ['RockShox ZEB 2025', 'FOX 36 2024', 'FOX 36 Live Valve 2024',
               'Öhlins RXF38 m.2', 'DVO Diamond 2019', 'Manitou Mezzer Pro',
               'Marzocchi Super Z 2025', 'Other Fork 2025'],
        shock: ['RockShox Super Deluxe 2023', 'FOX FLOAT X 2025', 'FOX DHX2 2024',
                'Marzocchi Bomber Air 2024', 'Other Shock 2025'],
        drive: ['Shimano XT Di2', 'SRAM Eagle AXS', 'SRAM Eagle Transmission',
                'Gates Carbon Drive', 'Pinion C1.12'],
        post: ['FOX Transfer Neo 2025', 'RockShox Reverb Stealth C1',
               'BikeYoke Revive', 'FOX Transfer SL 2025', 'OneUp V3']
    };
    const results = [];
    for (const [component, brands] of Object.entries({...componentCatalog, battery})) {
        const listed = Object.entries(brands).flatMap(([brand, families]) =>
            families.split('|').map(family => brand + ' ' + family)
        );
        const models = new Set([...listed, ...(variants[component] || [])]);
        for (const model of models) {
            for (const [key, equipment] of Object.entries(base.equipment)) {
                if (el('eq_' + key)) el('eq_' + key).value = equipment.type;
                el('model_' + key).value = equipment.model;
            }
            if (component === 'shock') {
                el('eq_shock').value = /Coil|DHX/i.test(model) ? 'Sprężynowy' : 'Powietrzny';
            }
            if (component === 'post') el('eq_post').value = 'Regulowana';
            el('model_' + component).value = model;
            const bike = {...base, equipment: readEquipment()};
            const services = automaticTemplates().filter(t =>
                t.k === component || t.k.startsWith(component + '-')
            );
            for (const service of services) {
                const guide = getServiceGuide({...service, id: 'cfg-' + service.k}, bike);
                const labels = [
                    guide.summary, guide.note, ...(guide.steps || []), ...(guide.tools || []),
                    ...(guide.materials || []), ...(guide.parts || []), ...(guide.torque || []),
                    ...(guide.links || []).map(([label]) => label)
                ].filter(Boolean);
                results.push({
                    id: [component, model, service.k],
                    schedule: [service.hours, service.days, service.calendarMonths, service.source],
                    docs: [guide.manual, service.manual, ...(guide.links || []).map(([, url]) => url)],
                    labels: labels.map(label => window.bsText(label))
                });
            }
        }
    }
    return results;
};
"""

URL_IN_PROSE = re.compile(r"https://[^\s]+")


def inject_probe(route):
    response = route.fetch()
    html = response.text()
    assert html.count(STARTUP) == 1, "The guide catalogue hook needs updating"
    route.fulfill(response=response, body=html.replace(STARTUP, GUIDE_PROBE + STARTUP, 1))


def collect(browser, locale):
    with browser.new_context(locale=locale) as context:
        page = context.new_page()
        page.route(URL, inject_probe)
        assert page.goto(URL, wait_until="domcontentloaded").status == 200
        assert page.locator("html").get_attribute("lang") == locale.split("-")[0]
        add_bike(page, "Audit bike", electric=True)
        return (
            page.evaluate("window.auditGuideCatalog()"),
            page.evaluate("window.bsI18nCatalog"),
        )


def urls(labels):
    return [url.rstrip(".") for label in labels for url in URL_IN_PROSE.findall(label)]


def verify_locale(english, polish, localized, locale, catalog):
    language = locale.split("-")[0]
    identical_translations = {
        entry["pl"] for entry in catalog.values() if entry["pl"] == entry.get(language)
    }
    for english_row, original, row in zip(english, polish, localized, strict=True):
        model = "/".join(row["id"])
        for field in ("id", "schedule", "docs"):
            assert original[field] == row[field], (locale, model, field)
        assert urls(original["labels"]) == urls(row["labels"]), (locale, model, "embedded URLs")
        assert row["labels"], (locale, model, "empty guide")
        for en, pl, translated in zip(english_row["labels"], original["labels"], row["labels"], strict=True):
            if language == "en":
                assert not POLISH_CHARACTERS.search(translated), (locale, model, translated)
            if language != "pl" and en != pl and pl not in identical_translations:
                assert translated != pl, (locale, model, translated)
    print(f"PASS {locale} · {len(localized)} generated instructions", flush=True)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        with playwright.chromium.launch(executable_path=CHROMIUM) as browser:
            polish, catalog = collect(browser, "pl-PL")
            english, _ = collect(browser, "en-GB")
            assert {row["id"][0] for row in polish} == {
                "fork", "shock", "drive", "brake", "post", "motor", "battery"
            }, "The model matrix is incomplete"
            verify_locale(english, polish, polish, "pl-PL", catalog)
            verify_locale(english, polish, english, "en-GB", catalog)
            for locale in LOCALES:
                if locale in {"pl-PL", "en-GB"}:
                    continue
                localized, _ = collect(browser, locale)
                verify_locale(english, polish, localized, locale, catalog)
