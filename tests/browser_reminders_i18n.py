"""Verify localized maintenance reminders and browser permission feedback."""
from playwright.sync_api import expect, sync_playwright

from browser_i18n import CHROMIUM, LOCALES, URL, add_bike


BIKE_NAME = "Łańcuch • Garaż"
SECOND_BIKE_NAME = "Dętki"
PERMISSION_TEXT = {
    "denied": "Brak zgody na powiadomienia.",
    "default": "Nie podjęto decyzji w sprawie powiadomień.",
    "error": "Nie można uzyskać zgody w tej przeglądarce.",
    "unsupported": "Ta przeglądarka nie obsługuje powiadomień.",
}
GRANTED = "Zgoda udzielona. Powiadomienia systemowe zależą od przeglądarki; przypomnienia w aplikacji działają niezależnie."

# Browser settings and permission outcomes are emulated. The application still
# reaches its normal settings, reminder and Notification code paths.
NOTIFICATION_PROBE = """
window.notificationCalls = [];
window.permissionResult = 'granted';
window.Notification = class {
    static get permission() {
        return sessionStorage.getItem('testNotificationPermission') || 'default';
    }
    static async requestPermission() {
        if (window.permissionResult === 'error') throw new Error('Permission request failed');
        sessionStorage.setItem('testNotificationPermission', window.permissionResult);
        return window.permissionResult;
    }
    constructor(title, options) {
        window.notificationCalls.push({title, ...options});
    }
};
"""


def translated(page, source):
    return page.evaluate("source => window.bsText(source)", source)


def message(page, key, values):
    return page.evaluate("([key, values]) => window.bsI18n.text(key, values)", [key, values])


def seed_reminders(page):
    page.evaluate("""() => {
        const key = 'bikeservice_public_v1';
        const data = JSON.parse(localStorage.getItem(key));
        const [first, second] = Object.values(data.bikes);
        const service = (id, name, hours, lastHours = 0) => ({
            id, name, hours, lastHours, lastDate: '2025-01-01', source: 'Orientacyjny'
        });
        first.hours = second.hours = 100;
        first.services = [
            service('cfg-drive', 'Serwis napędu', 10),
            service('cfg-fork-small', 'Mały serwis widelca', 100, 5),
            service('cfg-brake', 'Kontrola hamulców', 10)
        ];
        first.hiddenServiceIds = ['cfg-brake'];
        second.services = [service('cfg-tire', 'Kontrola opon', 100, 5)];
        localStorage.setItem(key, JSON.stringify(data));
    }""")


def check_reminders(browser, locale):
    lang = locale.split("-")[0]
    with browser.new_context(locale=locale, viewport={"width": 390, "height": 850}) as context:
        context.add_init_script(NOTIFICATION_PROBE)
        page = context.new_page()
        page.goto(URL, wait_until="domcontentloaded")
        add_bike(page, BIKE_NAME)
        add_bike(page, SECOND_BIKE_NAME)
        seed_reminders(page)
        page.reload(wait_until="domcontentloaded")
        urgent = message(page, "reminderUrgent", {"service": translated(page, "Serwis napędu")})
        upcoming = message(page, "reminderSoon", {"service": translated(page, "Mały serwis widelca")})
        second_upcoming = message(page, "reminderSoon", {"service": translated(page, "Kontrola opon")})
        separator = " : " if lang == "fr" else ": "
        expect(page.locator("#toast.show")).to_have_text(
            f"{BIKE_NAME}{separator}{urgent}; {upcoming} | {SECOND_BIKE_NAME}{separator}{second_upcoming}"
        )
        assert page.evaluate("window.notificationCalls.length") == 0

        page.locator("#moreBtn").click()
        status = page.locator("#notificationStatus")
        action = page.locator("#enableNotificationsBtn")
        for result, source in PERMISSION_TEXT.items():
            if result == "unsupported":
                page.evaluate("window.savedNotification = window.Notification; delete window.Notification")
            else:
                page.evaluate("result => window.permissionResult = result", result)
            expected = translated(page, source)
            if lang != "pl":
                assert expected != source, f"Missing translation for permission outcome: {result}"
            action.click()
            expect(status).to_have_text(expected)
            if result == "unsupported":
                page.evaluate("() => { window.Notification = window.savedNotification; }")
        assert page.evaluate("window.notificationCalls.length") == 0

        page.locator("#noticeWarn").uncheck()
        page.evaluate("window.permissionResult = 'granted'")
        action.click()
        expect(status).to_have_text(translated(page, GRANTED))
        notifications = page.evaluate("window.notificationCalls")
        assert [(entry["title"], entry["body"]) for entry in notifications] == [
            (f"BikeService • {BIKE_NAME}", urgent)
        ], notifications

        page.locator("#noticeWarn").check()
        notifications = page.evaluate("window.notificationCalls")
        assert [(entry["title"], entry["body"]) for entry in notifications[1:]] == [
            (f"BikeService • {BIKE_NAME}", f"{urgent}; {upcoming}"),
            (f"BikeService • {SECOND_BIKE_NAME}", second_upcoming),
        ], notifications

        page.reload(wait_until="domcontentloaded")
        page.locator("#moreBtn").click()
        expect(page.locator("#noticeWarn")).to_be_checked()
        assert page.evaluate("window.notificationCalls.length") == 0

    print(f"PASS {locale} · in-app reminders and emulated notification permissions", flush=True)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        with playwright.chromium.launch(executable_path=CHROMIUM) as browser:
            for locale in LOCALES:
                check_reminders(browser, locale)
