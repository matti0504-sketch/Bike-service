"""Check the translations embedded in the standalone BikeService page."""
import argparse
import collections
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys

LOCALES = ("pl", "en", "de", "fr", "it", "es", "cs")
PAGE = Path(__file__).resolve().parents[1] / "index.html"
PLACEHOLDER = re.compile(r"\{([a-zA-Z]+)\}")


class Labels(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sources = set()

    def handle_starttag(self, tag, attrs):
        source = dict(attrs).get("data-bs-i18n")
        if source:
            self.sources.add(source)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verbose", action="store_true", help="List individual missing keys")
    args = parser.parse_args()
    html = PAGE.read_text(encoding="utf-8")
    catalog, _ = json.JSONDecoder().raw_decode(html.split("const catalog = ", 1)[1])
    if not catalog:
        raise ValueError("The translation catalog is empty")
    errors = 0
    sources = collections.Counter(entry["pl"] for entry in catalog.values())
    labels = Labels()
    labels.feed(html)
    for source in sorted(labels.sources - sources.keys()):
        print(f"HTML label missing from the catalog: {source}")
        errors += 1
    for source, count in sources.items():
        if count > 1:
            print(f"Duplicate Polish source ({count}): {source}")
            errors += 1
    for locale in LOCALES:
        missing = []
        invalid = []
        for key, entry in catalog.items():
            value = entry.get(locale)
            if not isinstance(value, str) or not value.strip():
                missing.append(key)
            elif collections.Counter(PLACEHOLDER.findall(value)) != collections.Counter(
                PLACEHOLDER.findall(entry["pl"])
            ):
                invalid.append(key)
        errors += len(missing) + len(invalid)
        print(f"{locale}: {len(catalog) - len(missing)}/{len(catalog)} entries, "
              f"{len(missing)} missing, {len(invalid)} with invalid placeholders")
        if args.verbose:
            for key in missing:
                print(f"  missing {key}: {catalog[key]['pl']}")
            for key in invalid:
                print(f"  invalid placeholders {key}: {catalog[key][locale]}")
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
