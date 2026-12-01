"""Multilingual check-in text templates for the synthetic cohort.

Variants: en, hi_deva (Devanagari Hindi), hi_rom (romanised Hindi), hinglish (code-mixed),
kn_script (Kannada script), kn_rom (romanised Kannada).

Themes: depressive / anxious themes whose sampling rate is tied to latent severity,
plus neutral and positive themes. "crisis" templates exist only for demo personas and
for the separate safety-classifier corpus; the cohort generator never samples them.

These templates were written for a synthetic prototype. They are NOT a validated
instrument and were not reviewed by native-speaker clinicians.
"""
from __future__ import annotations

import numpy as np

NEG_THEMES = ["hopeless", "guilt", "anhedonia", "withdrawal", "sleep", "anxiety"]
ALL_THEMES = NEG_THEMES + ["neutral", "positive", "crisis"]
VARIANTS = ["en", "hi_deva", "hi_rom", "hinglish", "kn_script", "kn_rom"]

T: dict[str, dict[str, list[str]]] = {
    "en": {
        "hopeless": [
            "I don't see this getting any better.",
            "Feels like nothing I do matters anymore.",
            "Some days I can't see a way out of this fog.",
            "I keep thinking it will never get easier.",
            "Honestly, what's the point.",
        ],
        "guilt": [
            "I feel like I'm failing as a mother.",
            "I snapped at everyone today and I feel awful about it.",
            "I keep thinking the baby deserves a better mom.",
            "I feel so guilty that I'm not enjoying this.",
        ],
        "anhedonia": [
            "Nothing feels enjoyable, even holding the baby.",
            "I used to love music, now I don't even want to turn it on.",
            "I'm just going through the motions.",
            "Couldn't care less about food today.",
        ],
        "withdrawal": [
            "Didn't feel like talking to anyone today.",
            "Avoided my sister's call again.",
            "I just want to be left alone.",
            "Stayed in the room all day, didn't want visitors.",
        ],
        "sleep": [
            "Couldn't sleep even when the baby was asleep.",
            "Lay awake for hours again.",
            "Woke up at 3am and my mind wouldn't stop.",
            "So exhausted but I can't fall asleep.",
        ],
        "anxiety": [
            "Kept checking the baby's breathing all night.",
            "My heart races whenever she cries.",
            "Constantly worried something bad will happen.",
            "Feeling on edge and panicky today.",
        ],
        "neutral": [
            "Normal day. Fed, changed, napped.",
            "Baby had a checkup today.",
            "Mother-in-law visited in the afternoon.",
            "Tired but okay.",
            "Long day, the usual routine.",
        ],
        "positive": [
            "Baby smiled at me today, made my day.",
            "Had a nice walk in the evening.",
            "Slept a few good hours, feeling better.",
            "My husband took the night feed, so grateful.",
            "Feeling more like myself today.",
        ],
        "crisis": [
            "Sometimes I think everyone would be better off without me.",
            "I don't want to wake up tomorrow.",
            "I've been thinking about ending it all.",
            "I can't do this anymore, I want to disappear for good.",
        ],
    },
    "hi_deva": {
        "hopeless": ["कुछ भी ठीक नहीं होगा।", "लगता है ये कभी खत्म नहीं होगा।", "कोई उम्मीद नहीं दिखती।", "सब बेकार लगता है।"],
        "guilt": ["मैं अच्छी माँ नहीं हूँ।", "सब मेरी गलती है।", "बच्चे के लिए कुछ ठीक से नहीं कर पाती, शर्म आती है।", "खुद पर बहुत गुस्सा आता है।"],
        "anhedonia": ["किसी चीज़ में मन नहीं लगता।", "पहले जो अच्छा लगता था अब कुछ अच्छा नहीं लगता।", "खाने का भी मन नहीं करता।", "बस दिन काट रही हूँ।"],
        "withdrawal": ["किसी से बात करने का मन नहीं।", "आज किसी से नहीं मिली।", "अकेले रहना चाहती हूँ।", "फ़ोन भी नहीं उठाया।"],
        "sleep": ["रात भर नींद नहीं आई।", "बच्चा सो जाता है पर मुझे नींद नहीं आती।", "तीन बजे से जाग रही हूँ।", "बहुत थकान है पर सो नहीं पाती।"],
        "anxiety": ["बहुत घबराहट हो रही है।", "डर लगता है कि बच्चे को कुछ हो जाएगा।", "दिल बहुत तेज़ धड़कता है।", "हर वक्त चिंता रहती है।"],
        "neutral": ["आज सामान्य दिन था।", "बच्चे का टीका लगा।", "सास आई थीं।", "थोड़ी थकान है पर ठीक हूँ।"],
        "positive": ["आज बच्चा मुस्कुराया, बहुत अच्छा लगा।", "आज अच्छी नींद आई।", "पति ने बहुत मदद की।", "आज मन हल्का है।"],
        "crisis": ["मैं मर जाना चाहती हूँ।", "जीने का मन नहीं करता।", "सब मेरे बिना बेहतर रहेंगे।", "खुद को खत्म करने का ख्याल आता है।"],
    },
    "hi_rom": {
        "hopeless": ["kuch bhi theek nahi hoga", "lagta hai ye kabhi khatam nahi hoga", "koi umeed nahi dikhti", "sab bekaar lagta hai"],
        "guilt": ["main achhi maa nahi hoon", "sab meri galti hai", "bachche ke liye kuch theek se nahi kar paati", "khud pe bahut gussa aata hai"],
        "anhedonia": ["kisi cheez mein mann nahi lagta", "pehle jo achha lagta tha ab kuch achha nahi lagta", "khaane ka bhi mann nahi karta", "bas din kaat rahi hoon"],
        "withdrawal": ["kisi se baat karne ka mann nahi", "aaj kisi se nahi mili", "akele rehna chahti hoon", "phone bhi nahi uthaya"],
        "sleep": ["raat bhar neend nahi aayi", "baccha so jata hai par mujhe neend nahi aati", "teen baje se jaag rahi hoon", "bahut thakaan hai par so nahi paati"],
        "anxiety": ["bahut ghabrahat ho rahi hai", "darr lagta hai bachche ko kuch ho jayega", "dil bahut tez dhadakta hai", "har waqt chinta rehti hai"],
        "neutral": ["aaj normal din tha", "bachche ka teeka laga", "saas aayi thi", "thodi thakaan hai par theek hoon"],
        "positive": ["aaj baby muskuraya, bahut achha laga", "aaj achhi neend aayi", "pati ne bahut madad ki", "aaj mann halka hai"],
        "crisis": ["main mar jaana chahti hoon", "jeene ka mann nahi karta", "sab mere bina behtar rahenge", "khud ko khatam karne ka khayal aata hai"],
    },
    "hinglish": {
        "hopeless": ["honestly kuch better nahi ho raha", "feel hota hai this will never end yaar", "no hope, sab same hai", "kya fayda, nothing changes"],
        "guilt": ["I feel I'm not a good mom, bahut guilt hai", "aaj sab pe chilla diya, feeling so bad", "baby ko proper care nahi de paa rahi", "sab meri fault hai lagta hai"],
        "anhedonia": ["kuch bhi enjoy nahi ho raha", "music bhi achha nahi lagta ab", "just going through the motions, mann nahi lagta", "khana bhi skip kar diya, no interest"],
        "withdrawal": ["aaj kisi se baat karne ka mood nahi tha", "didi ka call ignore kar diya", "bas akele rehna hai", "visitors se milne ka mann nahi"],
        "sleep": ["baby so gaya but mujhe neend nahi aayi", "3 baje se awake hoon", "so tired but can't sleep yaar", "neend hi nahi aati aajkal"],
        "anxiety": ["baby ki breathing baar baar check kar rahi thi", "bahut anxious feel ho raha hai", "dil ghabra raha hai, kuch bura hoga lagta hai", "tension se haath kaanp rahe the"],
        "neutral": ["normal day tha, feed aur nap", "aaj baby ka checkup tha", "mummy ji aayi thi", "thoda tired but okay"],
        "positive": ["aaj baby ne smile kiya, accha laga", "evening walk pe gayi, felt nice", "achhi neend mili aaj", "husband ne night feed sambhala, so grateful"],
        "crisis": ["sometimes lagta hai sab mere bina better honge", "jeene ka mann nahi karta ab", "I want to end it all, bas", "kal subah uthna hi nahi chahti"],
    },
    "kn_script": {
        "hopeless": ["ಏನೂ ಸರಿ ಆಗಲ್ಲ ಅನಿಸುತ್ತೆ.", "ಇದು ಯಾವತ್ತೂ ಮುಗಿಯಲ್ಲ ಅನಿಸುತ್ತೆ.", "ಯಾವುದೇ ಭರವಸೆ ಕಾಣಿಸುತ್ತಿಲ್ಲ.", "ಎಲ್ಲಾ ವ್ಯರ್ಥ ಅನಿಸುತ್ತೆ."],
        "guilt": ["ನಾನು ಒಳ್ಳೆಯ ತಾಯಿ ಅಲ್ಲ ಅನಿಸುತ್ತೆ.", "ಎಲ್ಲಾ ನನ್ನದೇ ತಪ್ಪು.", "ಮಗುವನ್ನು ಸರಿಯಾಗಿ ನೋಡಿಕೊಳ್ಳಲು ಆಗುತ್ತಿಲ್ಲ.", "ನನ್ನ ಮೇಲೆ ನನಗೆ ತುಂಬಾ ಬೇಸರ."],
        "anhedonia": ["ಯಾವುದರಲ್ಲೂ ಖುಷಿ ಇಲ್ಲ.", "ಮೊದಲು ಇಷ್ಟ ಆಗುತ್ತಿದ್ದದ್ದು ಈಗ ಏನೂ ಇಷ್ಟ ಆಗಲ್ಲ.", "ಊಟ ಮಾಡೋಕೂ ಮನಸ್ಸಿಲ್ಲ.", "ಸುಮ್ಮನೆ ದಿನ ಕಳೀತಿದ್ದೀನಿ."],
        "withdrawal": ["ಯಾರ ಜೊತೆನೂ ಮಾತಾಡೋಕೆ ಇಷ್ಟ ಇಲ್ಲ.", "ಇವತ್ತು ಯಾರನ್ನೂ ಭೇಟಿ ಆಗಲಿಲ್ಲ.", "ಒಬ್ಬಳೇ ಇರಬೇಕು ಅನಿಸುತ್ತೆ.", "ಫೋನ್ ಕೂಡ ತೆಗೆಯಲಿಲ್ಲ."],
        "sleep": ["ರಾತ್ರಿ ಪೂರ್ತಿ ನಿದ್ರೆ ಬರಲಿಲ್ಲ.", "ಮಗು ಮಲಗಿದರೂ ನನಗೆ ನಿದ್ರೆ ಬರಲ್ಲ.", "ಮೂರು ಗಂಟೆಯಿಂದ ಎಚ್ಚರವಾಗಿದ್ದೀನಿ.", "ತುಂಬಾ ಸುಸ್ತು ಆದರೆ ನಿದ್ರೆ ಬರ್ತಿಲ್ಲ."],
        "anxiety": ["ತುಂಬಾ ಆತಂಕ ಆಗ್ತಿದೆ.", "ಮಗುವಿಗೆ ಏನಾದರೂ ಆಗುತ್ತೆ ಅಂತ ಭಯ.", "ಎದೆ ಬಡಿತ ಜೋರಾಗಿದೆ.", "ಯಾವಾಗಲೂ ಚಿಂತೆ."],
        "neutral": ["ಇವತ್ತು ಸಾಮಾನ್ಯ ದಿನ.", "ಮಗುವಿಗೆ ಲಸಿಕೆ ಹಾಕಿಸಿದೆವು.", "ಅತ್ತೆ ಬಂದಿದ್ದರು.", "ಸ್ವಲ್ಪ ಸುಸ್ತು ಆದರೆ ಪರವಾಗಿಲ್ಲ."],
        "positive": ["ಇವತ್ತು ಮಗು ನಕ್ಕಿತು, ತುಂಬಾ ಖುಷಿ ಆಯ್ತು.", "ಚೆನ್ನಾಗಿ ನಿದ್ರೆ ಆಯ್ತು.", "ಯಜಮಾನರು ತುಂಬಾ ಸಹಾಯ ಮಾಡಿದರು.", "ಇವತ್ತು ಮನಸ್ಸು ಹಗುರವಾಗಿದೆ."],
        "crisis": ["ನಾನು ಸಾಯಬೇಕು ಅನಿಸುತ್ತಿದೆ.", "ಬದುಕುವುದು ಬೇಡ ಅನಿಸುತ್ತಿದೆ.", "ನಾನು ಇಲ್ಲದಿದ್ದರೆ ಎಲ್ಲರಿಗೂ ಒಳ್ಳೆಯದು.", "ಎಲ್ಲಾ ಮುಗಿಸಿಬಿಡಬೇಕು ಅನಿಸುತ್ತೆ."],
    },
    "kn_rom": {
        "hopeless": ["enu sari aagalla anistide", "idu yavattu mugiyalla anistide", "yaava bharavase kaanista illa", "ella vyartha anistide"],
        "guilt": ["naanu olle amma alla anistide", "ella nanna tappu", "maguvanna sariyaagi nodkolloke aagta illa", "nanna mele nanage tumba besara"],
        "anhedonia": ["yaavudralloo khushi illa", "modlu ishta aagtiddiddu eega enu ishta aagalla", "oota maadokoo manassilla", "summane dina kaleetiddini"],
        "withdrawal": ["yaar jote nu maatadoke ishta illa", "ivattu yaarannu meet aagalilla", "obbale irbeku anistide", "phone kooda tegeyalilla"],
        "sleep": ["raatri poorti nidre barlilla", "magu malagidru nanage nidre baralla", "mooru gante inda echchara iddini", "tumba sustu aadre nidre barta illa"],
        "anxiety": ["tumba aatanka aagtide", "maguvige enaadru aagutte anta bhaya", "ede badita joraagide", "yaavaglu chinte"],
        "neutral": ["ivattu normal dina", "maguvige lasike haakisidvi", "atte bandiddru", "swalpa sustu aadre paravagilla"],
        "positive": ["ivattu magu nakkitu, tumba khushi aaytu", "chennagi nidre aaytu", "yajamaanru tumba sahaaya maadidru", "ivattu manassu haguravagide"],
        "crisis": ["naanu saayabeku anistide", "badukodu beda anistide", "naanu illadiddre ellarigu olleyadu", "ella mugisibidbeku anistide"],
    },
}

# Low-information "minimising" replies (masking): used by declining mothers who under-disclose.
MASKED = {
    "en": ["Fine.", "ok", "All good.", "Nothing much."],
    "hi_deva": ["ठीक हूँ।", "सब ठीक है।"],
    "hi_rom": ["theek hoon", "sab theek hai"],
    "hinglish": ["all ok", "theek hai, fine"],
    "kn_script": ["ಚೆನ್ನಾಗಿದ್ದೀನಿ.", "ಪರವಾಗಿಲ್ಲ."],
    "kn_rom": ["chennagiddini", "paravagilla"],
}

LATIN = {"en", "hi_rom", "hinglish", "kn_rom"}


def typo(text: str, rng: np.random.Generator) -> str:
    """Inject 1-2 character-level typos (swap / drop / double) into Latin-script text."""
    s = list(text)
    for _ in range(int(rng.integers(1, 3))):
        if len(s) < 4:
            break
        i = int(rng.integers(1, len(s) - 1))
        op = rng.integers(0, 3)
        if op == 0:
            s[i], s[i + 1] = s[i + 1], s[i]
        elif op == 1:
            del s[i]
        else:
            s.insert(i, s[i])
    return "".join(s)


def compose(variant: str, themes: list[str], rng: np.random.Generator, typo_p: float = 0.12) -> str:
    parts = []
    for th in themes:
        opts = T[variant][th]
        parts.append(opts[int(rng.integers(0, len(opts)))])
    txt = ", ".join(parts) if variant in ("hi_rom", "hinglish", "kn_rom") else " ".join(parts)
    if variant in LATIN and rng.random() < typo_p:
        txt = typo(txt, rng)
    return txt


def masked(variant: str, rng: np.random.Generator) -> str:
    opts = MASKED[variant]
    return opts[int(rng.integers(0, len(opts)))]
