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
NUMBER = re.compile(r"\d+(?:[.,]\d+)?")
MEASUREMENT = re.compile(r"(\d+(?:[.,]\d+)?)\s*-?\s*(mm|ml|N·m|wt|h|%)(?!\w)", re.IGNORECASE)
TECHNICAL_NAMES = re.compile(
    r"(?<!\w)(?:RockShox Suspension Cleaner|RockShox|DebonAir\+?|Charger RC|"
    r"Maxima PLUSH Dynamic Suspension Lube Light|Maxima PLUSH 3wt|"
    r"SRAM Butter(?: Grease)?|E-Optimized|FOX BIKE APP|Park Tool CC-4|"
    r"Shimano TL-CN42|MAGURA Royal Blood|DOT|E-TUBE PROJECT|PowerLock|Flattop|Reverb|"
    r"TrailHead|Step-Cast|Live Valve|Micro Spline|LINKGLIDE|GRIP2?|FIT4|RAIL)(?!\w)",
    re.IGNORECASE,
)
JS_STRING = re.compile(r"""'([^'\n]+)'|"([^"\n]+)" """.strip())
POLISH_CHARACTERS = re.compile(r"[ąćęłńóśźż]", re.IGNORECASE)


def numbers(text):
    return [value.replace(",", ".") for value in NUMBER.findall(text)]


def measurements(text):
    return [(value.replace(",", "."), unit.casefold()) for value, unit in MEASUREMENT.findall(text)]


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
    guide = html.split("function getServiceGuide", 1)[1].split("function evalService", 1)[0]
    normalized_sources = {source.casefold() for source in sources}
    for match in JS_STRING.finditer(guide):
        source = (match[1] or match[2]).strip()
        if (
            POLISH_CHARACTERS.search(source)
            and not re.search(r"[<>{}\\]", source)
            and source.casefold() not in normalized_sources
        ):
            print(f"Guide text missing from the catalog: {source}")
            errors += 1
    for locale in LOCALES:
        missing = []
        invalid = []
        mismatched_numbers = []
        mismatched_units = []
        mismatched_names = []
        for key, entry in catalog.items():
            value = entry.get(locale)
            if not isinstance(value, str) or not value.strip():
                missing.append(key)
            elif collections.Counter(PLACEHOLDER.findall(value)) != collections.Counter(
                PLACEHOLDER.findall(entry["pl"])
            ):
                invalid.append(key)
            if not isinstance(value, str) or not value.strip():
                continue
            if numbers(value) != numbers(entry["pl"]):
                mismatched_numbers.append(key)
            if measurements(value) != measurements(entry["pl"]):
                mismatched_units.append(key)
            source_names = {name.casefold() for name in TECHNICAL_NAMES.findall(entry["pl"])}
            translated_names = {name.casefold() for name in TECHNICAL_NAMES.findall(value)}
            removed_names = source_names - translated_names
            if removed_names:
                mismatched_names.append((key, ", ".join(sorted(removed_names))))
        errors += len(missing) + len(invalid) + len(mismatched_numbers) + len(mismatched_units) + len(mismatched_names)
        print(f"{locale}: {len(catalog) - len(missing)}/{len(catalog)} entries, "
              f"{len(missing)} missing, {len(invalid)} with invalid placeholders, "
              f"{len(mismatched_numbers)} with different numbers, "
              f"{len(mismatched_units)} with different measurements, "
              f"{len(mismatched_names)} with missing technical names")
        if args.verbose:
            for key in missing:
                print(f"  missing {key}: {catalog[key]['pl']}")
            for key in invalid:
                print(f"  invalid placeholders {key}: {catalog[key][locale]}")
            for key in mismatched_numbers:
                print(f"  different numbers {key}: {catalog[key][locale]}")
            for key in mismatched_units:
                print(f"  different measurements {key}: {catalog[key][locale]}")
            for key, names in mismatched_names:
                print(f"  missing technical names {key}: {names}")
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
