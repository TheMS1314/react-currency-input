# Currency input silently drops digits before onChange

[Albert master](https://github.com/meetalbert/react-currency-input/tree/97236937611853af44f734668541d23d6b5c0f93) · React 15.6.2 · Node 24.22.3 · ICU 78.3 · Linux

## Smallest demonstration

Mount the component with default precision 2 and a parent that stores the masked first argument of onChange as the next value, as in the README. Start at 12.34. Append an ASCII 5 at the end. The callback emits 123.45. Reset and append Arabic-Indic ٥ (U+0665) instead. The original emits 12.34 again. The change event fires successfully and both callback arguments agree on the wrong amount. A nonzero check would accept it.

A second case in US English replaces the field with the five digits 1٢۳4٥ (U+0031, U+0662, U+06F3, U+0034, U+0665). The callback reports 0.14 instead of 123.45. A third case uses only ASCII digits on a Persian host. The correct callback value 123.45 comes back as 0.00 when the parent feeds it back through the value prop.

## Why it happens

[mask.js](https://github.com/meetalbert/react-currency-input/blob/97236937611853af44f734668541d23d6b5c0f93/src/mask.js#L23-L25) extracts ASCII digits only. [prepareProps](https://github.com/meetalbert/react-currency-input/blob/97236937611853af44f734668541d23d6b5c0f93/src/index.js#L67-L99) independently strips characters before parsing strings and then formats values using the host locale. Thus even a numeric prop can reach the mask as non-ASCII digits.

The patch normalizes Arabic-Indic, extended Arabic-Indic, Devanagari, Bengali, Thai, Myanmar and fullwidth decimal digits plus two minus variants before either destructive step. It pins internal formatting to ungrouped en-US while retaining Intl rounding. The mask still controls output separators and precision. No new runtime dependency. The patch targets master. The [autofocus compiled build](https://github.com/meetalbert/react-currency-input/tree/91dcadc401a2669a3f3851a7a18f1ad4a081b83a/lib) also reproduces the defect and would require a separate rebuild if distributed directly.

## Correctness benchmark

Each column counts correct outputs. The middle column isolates the toFixed change from PR 69 on Albert master. It does not run that entire PR.

| Check | Original | Formatting only | Patch |
|---|---:|---:|---:|
| Masked and numeric callback | 600/5400 | 600/5400 | 5400/5400 |
| Callback plus controlled rerender | 200/5400 | 600/5400 | 5400/5400 |
| String prop and rendered amount | 200/5400 | 600/5400 | 5400/5400 |
| Numeric prop, 100 distinct values per locale | 200/600 | 600/600 | 600/600 |
| Rounding 1.005 to 1.01 | 2/6 | 0/6 | 6/6 |

Each build runs 100 integer-cent inputs × 9 digit layouts (ASCII, seven additional scripts and mixed) × six verified process locales (en-US, fa-IR, ar-EG, bn-BD, sv-SE, my-MM). Numeric prop inputs repeat across layouts and are counted once per distinct input per locale above. The independent single-digit append test covers digits 0–9 in eight layouts in en-US. Both original builds pass 10/80, the patch passes 80/80. These are deliberately weighted correctness cases, not population frequencies or speed measurements.

Tests simulate React change events in jsdom. They do not exercise real mobile keyboards, IME composition or payment processing. The change preserves ASCII output, assumes configured separators and does not implement general locale parsing, arbitrary-precision arithmetic, or complete Unicode coverage. As with existing ASCII digits, avoid numeric affixes because their digits can be counted as input. Unsupported digit sets can still be dropped.

## Reproduce

Use Bash, Git, GNU sed, Python 3, Node with full ICU and npm 11 in an isolated development directory. The pinned legacy dev dependencies emit deprecation warnings. Install scripts are disabled. Run from this directory.

    bash run.sh

The script clones the pinned source into a new run directory, installs locked dependencies, builds all three variants, runs the locale matrix and regression suites, and tests the compiled autofocus build. Baseline regression failures are expected. The fixed suite must pass. To check the saved measurements offline run

    python3 verify.py evidence/results.jsonl

See evidence/ for per-layout aggregate counts with example event values, append results and test logs. Apply fix.patch with git apply at the pinned master revision. The patch includes ten new tests alongside the original 63.
