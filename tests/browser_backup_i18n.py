"""Verify localized backup, import and data recovery in Chromium."""
from copy import deepcopy
import json

from playwright.sync_api import expect, sync_playwright

from browser_i18n import CHROMIUM, LOCALES, URL, add_bike


STORAGE_KEY = "bikeservice_public_v1"
BIKE_NAME = "Garaż • Łańcuch"
CORRUPT_BYTES = '{"bikes":'
IMPORT_CONFIRMATION = "Import zastąpi cały aktualny garaż, historię i koszty. Kontynuować?"
IMPORT_PREFIXES = {
    "pl": "Import odrzucony:",
    "en": "Import rejected:",
    "de": "Import abgelehnt:",
    "fr": "Import refusé :",
    "it": "Importazione rifiutata:",
    "es": "Importación rechazada:",
    "cs": "Import odmítnut:",
}


def stored(page):
    return page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)


def localized(page, source):
    return page.evaluate("value => window.bsText(value)", source)


def download_backup(page):
    page.locator("#moreBtn").click()
    advanced = page.locator("#moreModal details").filter(has=page.locator("#exportBtn"))
    advanced.locator("summary").click()
    with page.expect_download() as downloaded:
        page.locator("#exportBtn").click()
    download = downloaded.value
    return download.suggested_filename, download.path().read_bytes()


def upload(page, data):
    page.locator("#importFile").set_input_files({
        "name": "bikeservice-test.json",
        "mimeType": "application/json",
        "buffer": data,
    })


def upload_and_confirm(page, data, accept):
    upload(page, data)
    dialog = page.locator("#bikeDialog")
    expect(dialog.locator("p")).to_have_text(localized(page, IMPORT_CONFIRMATION))
    dialog.locator(".dialogAccept" if accept else ".dialogCancel").click()
    expect(dialog).to_be_hidden()


def check_backup_workflow(browser, locale):
    lang = locale.split("-")[0]
    with browser.new_context(locale=locale, viewport={"width": 390, "height": 850}) as context:
        page = context.new_page()
        page.goto(URL, wait_until="domcontentloaded")
        add_bike(page, BIKE_NAME, electric=True)
        page.evaluate("""key => {
            const data = JSON.parse(localStorage.getItem(key));
            const bike = data.bikes[data.activeBike];
            bike.history.push(
                {id: 'ride-1', date: '2025-01-03', kind: 'ride', title: 'Trening', km: 12, h: 1, note: 'Łańcuch'},
                {id: 'service-1', date: '2025-01-04', kind: 'service', title: 'Serwis', atHours: 1, method: 'Samodzielnie'},
                {id: 'cost-1', date: '2025-01-05', kind: 'cost', title: 'Dętki', amount: 25}
            );
            localStorage.setItem(key, JSON.stringify(data));
        }""", STORAGE_KEY)
        page.reload(wait_until="domcontentloaded")
        filename, serialized = download_backup(page)
        assert filename.startswith("bikeservice-") and filename.endswith(".json")
        backup = json.loads(serialized)
        assert backup["bikes"][backup["activeBike"]]["name"] == BIKE_NAME

        storage_before = stored(page)
        prefix = IMPORT_PREFIXES[lang]
        upload(page, CORRUPT_BYTES.encode())
        expect(page.locator("#toast.show")).to_have_text(f"{prefix} {localized(page, 'Błąd pliku JSON')}")
        assert stored(page) == storage_before

        upload(page, b'{}')
        structure_error = localized(page, "Nieprawidłowa struktura garażu.")
        expect(page.locator("#toast.show")).to_have_text(f"{prefix} {structure_error}")
        assert stored(page) == storage_before

        broken_interval = deepcopy(backup)
        broken_interval["bikes"][backup["activeBike"]]["services"][0]["hours"] = 0
        upload(page, json.dumps(broken_interval).encode())
        error = page.evaluate("bike => window.bsI18n.text('invalidBackupInterval', {bike})", BIKE_NAME)
        expect(page.locator("#toast.show")).to_have_text(f"{prefix} {error}")
        assert stored(page) == storage_before

        add_bike(page, "Temporary bicycle")
        before_cancel = stored(page)
        upload_and_confirm(page, serialized, accept=False)
        assert stored(page) == before_cancel

        upload_and_confirm(page, serialized, accept=True)
        expect(page.locator(".bike-tab-name")).to_have_text([BIKE_NAME])
        restored = json.loads(stored(page))
        assert restored["bikes"][restored["activeBike"]]["history"] == backup["bikes"][backup["activeBike"]]["history"]

        page.evaluate("([key, value]) => localStorage.setItem(key, value)", [STORAGE_KEY, CORRUPT_BYTES])
        page.reload(wait_until="domcontentloaded")
        warning = page.locator("#storageRecoveryWarning")
        expect(warning).to_be_visible()
        expect(warning).to_contain_text(localized(
            page,
            "Błąd odczytu danych. Zapis zablokowany. W ustawieniach wyeksportuj dane odzyskiwania lub zaimportuj sprawną kopię.",
        ))
        recovery_filename, recovery_data = download_backup(page)
        expect(warning).to_be_visible()
        expected_filename = page.evaluate(
            "date => window.bsI18n.text('backupRecoveryFilename', {date})",
            filename.removeprefix("bikeservice-").removesuffix(".json"),
        )
        assert recovery_filename == expected_filename
        assert recovery_data == CORRUPT_BYTES.encode() and stored(page) == CORRUPT_BYTES

        upload_and_confirm(page, serialized, accept=True)
        expect(warning).to_have_count(0)
        expect(page.locator(".bike-tab-name")).to_have_text([BIKE_NAME])
        assert json.loads(stored(page)) == restored

    print(f"PASS {locale} · backup, rejected imports and recovery", flush=True)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        with playwright.chromium.launch(executable_path=CHROMIUM) as browser:
            for locale in LOCALES:
                check_backup_workflow(browser, locale)
