"""
Verse matcher — thin compatibility wrapper around quran_search.
Kept for any code that still calls find_best_match() directly.
"""
from quran_search import find_best_verse


def find_best_match(user_text: str):
    """
    Find best matching verse for user_text.
    Returns: (best_match_dict, score_0_to_1, verse_text, surah_name, verse_key)
    """
    result = find_best_verse(user_text)
    if not result:
        return None, 0.0, "", "", ""

    raw_score = result.get("_score", 0.0)
    # Normalize: max score = 3 pts × number of tokens (all exact matches)
    from quran_search import normalize_arabic
    tokens = [t for t in normalize_arabic(user_text).split() if t]
    max_score = max(len(tokens) * 3.0, 1.0)
    normalized_score = min(raw_score / max_score, 1.0)

    verse_text = result.get("uthmani", result.get("standard", ""))
    surah_name = result.get("sura_name", "")
    verse_key = f"{result.get('sura_id', '')}:{result.get('aya_id', '')}"

    return result, normalized_score, verse_text, surah_name, verse_key
