---
title: Quran Recitation Validator
emoji: 📖
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# Quran Recitation Validator

[![HuggingFace Space](https://img.shields.io/badge/🤗%20HuggingFace-Space-yellow)](https://huggingface.co/spaces/NightPrince/quran-validator)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.11-blue)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-teal)](https://fastapi.tiangolo.com)

An Arabic NLP tool that validates Quran recitation by comparing recited text against the official Uthmanic corpus. Supports both **standard (Imla'i)** and **Uthmani** script, multi-verse ranges, and per-word tashkeel (diacritics) comparison.

![Architecture](architecture.svg)

---

## Features

- **Dual-script support** — accepts standard or Uthmani input, normalizes both to a canonical form before comparison
- **Multi-verse ranges** — validate a full surah passage (e.g. `2:1-5`)
- **Word-level diff** — highlights substitutions, insertions, and deletions at the word level
- **Tashkeel (diacritics) checking** — optionally compares full diacritical marks
- **123/124 tests passing** (99.2%) across normalization, search, and validation logic
- **Zero cloud dependencies** — all Quran data is local JSON

---

## Live Demo

Try it on **[HuggingFace Spaces](https://huggingface.co/spaces/nightprincey/quran-validator)** — no setup needed.

---

## API

### `POST /api/validate`

```json
{
  "text": "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِیمِ"
}
```

**Response:**
```json
{
  "verses": [
    {
      "verse_key": "1:1",
      "is_correct": true,
      "wer": 0.0,
      "word_results": [
        { "recited": "بسم", "reference": "بسم", "correct": true },
        ...
      ]
    }
  ]
}
```

Input can be:
- A raw verse (auto-detected by fuzzy search)
- A verse key: `"1:1"` or `"2:255"`
- A range: `"2:1-5"`

### `GET /api/health`

```json
{ "status": "ok", "version": "2.2.0" }
```

---

## Architecture

```
Input Text
    │
    ▼
Mode Detection (verse key / range / raw text)
    │
    ▼
Normalizer v2.2
    ├── NFC unicode normalization
    ├── Word-level Uthmani→standard map  (2,017 entries, 100% ٰ accuracy)
    ├── Strip tashkeel / harakat
    ├── Superscript alef fallback (ٰ → ا)
    ├── Alef variants → ا
    ├── Hamza variants → ء
    └── ى → ي
    │
    ▼
Quran Search  (BM25-style token search over 6,236 verses)
    │
    ▼
Word Diff + Tashkeel comparison (Levenshtein-based alignment)
    │
    ▼
JSON Response (is_correct, wer, per-word results)
```

---

## Running Locally

### With Docker (recommended)

```bash
git clone https://github.com/nightprincey/quran-validator
cd quran-validator
docker build -t quran-validator .
docker run -p 7860:7860 quran-validator
# Open http://localhost:7860
```

### Without Docker

**Requirements:** Python 3.11+, Node 18+

```bash
# Build frontend
cd frontend
npm install
npm run build
cd ..

# Install Python deps
pip install -r requirements.txt

# Start server
python -m uvicorn app:app --host 0.0.0.0 --port 7860
# Open http://localhost:7860
```

---

## Project Structure

```
quran-validator/
├── app.py                  # FastAPI server (port 7860) + SPA fallback
├── validator_mcp.py        # Core validation logic
├── normalizer.py           # Arabic normalizer v2.2
├── quran_db.py             # Verse lookup
├── quran_search.py         # Fuzzy verse search
├── multi_verse.py          # Multi-verse range handling
├── tashkeel.py             # Diacritics comparison
├── verse_matcher.py        # Alignment utilities
├── requirements.txt        # Python deps (fastapi, uvicorn, pydantic)
├── Dockerfile              # Multi-stage: Node builder + Python slim
├── architecture.svg        # Architecture diagram
├── data/
│   ├── quran.json          # Full Quran corpus (standard + Uthmani, ~5MB)
│   └── uthmani_standard_map.json  # 2,017 word-level normalization pairs
└── frontend/               # React + Vite test UI
    └── src/App.jsx
```

---

## Normalization Details

The normalizer handles the major divergences between Uthmani and standard (Imla'i) script:

| Uthmani | Standard | Rule |
|---------|----------|------|
| `ٱلرَّحۡمَٰنِ` | `الرحمن` | Word-map lookup |
| `كِتَٰبَ` | `كتاب` | ٰ → ا (word-map) |
| `عَلَىٰ` | `على` | ٰ dropped after ى |
| `ءَاتَیۡنَٰهُمُ` | `اتيناهم` | Word-initial ءا → ا, ٰ → ا |
| `ٱللَّهِ` | `الله` | ٱ (wasla) → ا |
| `إِبۡرَٰهِیمَ` | `إبراهيم` | Word-map |

---

## Changelog

| Version | Changes |
|---------|---------|
| v2.2.0 | Word-level Uthmani map (2,017 entries), 100% ٰ accuracy, الرحمن fixed |
| v2.1.0 | Contextual ٰ rule: replace unless preceded by ى/ذ/ه/ل |
| v2.0.0 | Multi-verse support, tashkeel comparison |
| v1.0.0 | Single-verse validation, Levenshtein distance |

---

## License

MIT — see [LICENSE](LICENSE)

