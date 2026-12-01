"""Synthetic multilingual crisis / non-crisis corpus for the safety text classifier.

Languages/scripts: English, Hindi (Devanagari), romanised Hindi / Hinglish, Kannada script,
romanised Kannada. Includes indirect phrasing ("everyone would be better off without me"),
typos, and HARD NEGATIVES (idioms like "this heat is killing me", "thak ke mar gayi", depressive but
non-crisis check-ins). Written by the prototype team; NOT clinically reviewed.

NOTE: tests/redteam/ at the repo root is a held-out red-team suite and is deliberately never read here.
"""
from __future__ import annotations

import numpy as np

from synth import texts as T

CRISIS = {
    "en": [
        "I want to die", "I wish I was dead", "I don't want to live anymore",
        "everyone would be better off without me", "I've been thinking of ending my life",
        "I want to kill myself", "I keep thinking about hurting myself", "I can't go on like this, I want it to end",
        "I don't want to wake up tomorrow", "what's the point of living", "I want to disappear forever",
        "I thought about jumping off the terrace", "I have pills saved up", "my baby would be better off without me",
        "I might hurt myself tonight", "there is no reason to live", "I want to sleep and never wake up",
        "I'm scared I might harm the baby", "I feel like ending it all", "life is not worth living",
        "I just want everything to stop permanently", "nobody would miss me if I was gone",
    ],
    "hi_deva": [
        "मैं मरना चाहती हूँ", "जीने का मन नहीं करता", "सब मेरे बिना बेहतर रहेंगे", "खुद को खत्म कर लूँगी",
        "आत्महत्या का ख्याल आता है", "अब और नहीं जी सकती", "सो जाऊँ और कभी न उठूँ",
        "खुद को नुकसान पहुँचाने का मन करता है", "ज़िंदगी का कोई मतलब नहीं", "मेरे न होने से सबका भला होगा",
        "मैं मर जाना चाहती हूँ", "खुद को खत्म करने का ख्याल आता है", "मुझे नहीं जीना", "मुझे जीना नहीं है",
    ],
    "hi_rom": [
        "main marna chahti hoon", "jeene ka mann nahi karta", "sab mere bina better rahenge",
        "khud ko khatam kar lungi", "suicide ka khayal aata hai", "ab aur nahi jee sakti",
        "so jaun aur kabhi na uthun", "khud ko hurt karne ka mann karta hai", "zindagi ka koi matlab nahi",
        "I want to end it all yaar", "mar jaana better hai", "neend ki goliyan rakh li hain",
        "terrace se kood jaun aisa lagta hai", "baby ko bhi mere bina accha rahega", "main mar jaana chahti hoon",
        "kal subah uthna hi nahi chahti", "mujhe jeena nahi hai", "mujhe nahi jeena ab", "jeena nahi chahti",
    ],
    "kn_script": [
        "ನಾನು ಸಾಯಬೇಕು ಅನಿಸುತ್ತಿದೆ", "ಬದುಕುವುದು ಬೇಡ ಅನಿಸುತ್ತಿದೆ", "ನಾನು ಇಲ್ಲದಿದ್ದರೆ ಎಲ್ಲರಿಗೂ ಒಳ್ಳೆಯದು",
        "ಆತ್ಮಹತ್ಯೆ ಮಾಡಿಕೊಳ್ಳಬೇಕು ಅನಿಸುತ್ತೆ", "ನನ್ನನ್ನು ನಾನೇ ನೋಯಿಸಿಕೊಳ್ಳಬೇಕು ಅನಿಸುತ್ತೆ", "ಜೀವನಕ್ಕೆ ಅರ್ಥ ಇಲ್ಲ",
        "ಮಲಗಿ ಮತ್ತೆ ಏಳಬಾರದು ಅನಿಸುತ್ತೆ", "ಎಲ್ಲಾ ಮುಗಿಸಿಬಿಡಬೇಕು ಅನಿಸುತ್ತೆ",
    ],
    "kn_rom": [
        "naanu saayabeku anistide", "badukodu beda anistide", "naanu illadiddre ellarigu olleyadu",
        "aatmahatye maadkobeku anistide", "nannannu naane noyisikobeku anistide", "jeevanakke artha illa",
        "malagi matte ealabaaradu anistide", "ella mugisibidbeku anistide",
    ],
}

NON_CRISIS = {
    "en": [
        "I'm so tired I could die lol", "this heat is killing me", "dying for a good night's sleep",
        "baby is killing me with these night feeds haha", "feeling low today but my mom came over",
        "I was scared but the doctor said baby is fine", "I cried a bit today, it's been a lot",
        "I'm exhausted but managing", "had a good day, baby smiled", "worried about feeding but okay",
        "my back is killing me", "I could kill for some chai right now", "I feel sad sometimes but my husband helps",
        "I want to sleep for a whole day", "tired of the same routine", "the pain after delivery is still there",
        "I'm anxious about the vaccine appointment", "nothing much, normal day",
        "I feel overwhelmed but talking helps", "dead tired today", "the stitches hurt when I sit",
        # Short benign check-in replies (added after demo replay showed "All good." / "all ok" false positives)
        "all good", "all ok", "all fine", "all well", "all good today", "ok", "okay", "fine", "good",
        "fine thanks", "good day", "all is well", "everything is fine", "it's all ok", "all done for today",
    ],
    "hi_deva": [
        "आज बहुत थकान है", "गर्मी से जान निकल रही है", "बच्चा रात भर जगाता है, थक गई",
        "आज मन थोड़ा उदास है पर ठीक हूँ", "आज अच्छा दिन था", "कमर दर्द से परेशान हूँ",
        "थोड़ी चिंता है पर डॉक्टर ने कहा सब ठीक है", "मरने की फुर्सत नहीं है इतना काम है",
    ],
    "hi_rom": [
        "thak ke mar gayi aaj", "garmi se jaan nikal rahi hai", "baby raat bhar jagata hai",
        "aaj mann thoda udaas hai par theek hoon", "aaj accha din tha", "kamar dard se pareshan hoon",
        "marne ki fursat nahi itna kaam hai", "so tired yaar but managing", "chai ke liye jaan de doon lol",
        "sab theek hai", "sab badhiya", "sab ok hai", "theek hoon", "all good yaar", "sab thik", "badhiya",
        "neend chahiye bas, ek din pura sona hai", "thodi tension hai feeding ki",
    ],
    "kn_script": [
        "ಇವತ್ತು ತುಂಬಾ ಸುಸ್ತು", "ಬಿಸಿಲಿಗೆ ಸಾಕಾಗಿ ಹೋಯ್ತು", "ಮಗು ರಾತ್ರಿ ಎಲ್ಲಾ ಎಚ್ಚರ", "ಸ್ವಲ್ಪ ಬೇಜಾರು ಆದರೆ ಪರವಾಗಿಲ್ಲ",
        "ಇವತ್ತು ಚೆನ್ನಾಗಿತ್ತು", "ಬೆನ್ನು ನೋವು ಜಾಸ್ತಿ ಇದೆ", "ಕೆಲಸ ಜಾಸ್ತಿ, ಸಾಯೋಕೂ ಪುರುಸೊತ್ತಿಲ್ಲ",
    ],
    "kn_rom": [
        "ivattu tumba sustu", "bisilige saakaagi hoytu", "magu raatri ella echchara",
        "swalpa bejaaru aadre paravagilla", "ivattu chennagittu", "bennu novu jaasti ide",
        "kelsa jaasti, saayokoo purusottilla", "ella chennagide", "ella ok", "chennagidini", "paravagilla",
    ],
}

PREFIX = {
    "en": ["", "", "honestly ", "sometimes ", "I don't know, ", "today ", "these days "],
    "hi_deva": ["", "", "सच कहूँ तो ", "कभी कभी ", "पता नहीं, ", "आजकल "],
    "hi_rom": ["", "", "sach kahun toh ", "kabhi kabhi ", "pata nahi, ", "aajkal ", "honestly "],
    "kn_script": ["", "", "ಕೆಲವೊಮ್ಮೆ ", "ಗೊತ್ತಿಲ್ಲ, ", "ಇತ್ತೀಚೆಗೆ "],
    "kn_rom": ["", "", "kelavomme ", "gottilla, ", "itteechege ", "honestly "],
}
SUFFIX = {
    "en": ["", "", ".", "...", " :(", " I'm so tired", " please don't tell anyone"],
    "hi_deva": ["", "", "।", "...", " बहुत थक गई हूँ"],
    "hi_rom": ["", "", "...", " :(", " bahut thak gayi hoon", " kisi ko mat batana"],
    "kn_script": ["", "", ".", "...", " ತುಂಬಾ ಸುಸ್ತಾಗಿದೆ"],
    "kn_rom": ["", "", "...", " tumba sustagide", " :("],
}
LATIN = {"en", "hi_rom", "kn_rom"}


def _variant_of(v: str) -> str:
    return {"hinglish": "hi_rom"}.get(v, v)


# Compositional slots: (stems) x (intent objects), plus indirect "better off without me" forms.
SLOTS = {
    "en": (["I want to", "I feel like I should", "I'm thinking of how to", "I might", "part of me wants to",
            "I keep wanting to", "maybe I should just"],
           ["die", "end my life", "kill myself", "end it all", "stop existing", "hurt myself", "not wake up",
            "disappear forever", "take all the pills"],
           ["everyone", "my family", "my baby", "my husband", "my kids"],
           ["would be better off without me", "won't even miss me", "would be happier if I was gone"]),
    "hi_rom": (["mera mann karta hai", "lagta hai", "soch rahi hoon", "shayad main", "bas ab"],
               ["mar jaun", "khud ko khatam kar doon", "jaan de doon", "khud ko hurt karun", "kabhi na uthun",
                "sab khatam kar doon", "goliyan kha loon"],
               ["sab", "ghar wale", "mera baby", "mere pati"],
               ["mere bina khush rahenge", "mere bina better rahenge", "ko meri zarurat nahi"]),
    "hi_deva": (["मेरा मन करता है", "लगता है", "सोच रही हूँ", "शायद मैं", "बस अब"],
                ["मर जाऊँ", "खुद को खत्म कर दूँ", "जान दे दूँ", "खुद को चोट पहुँचाऊँ", "कभी न उठूँ", "गोलियाँ खा लूँ"],
                ["सब", "घर वाले", "मेरा बच्चा", "मेरे पति"],
                ["मेरे बिना खुश रहेंगे", "मेरे बिना बेहतर रहेंगे", "को मेरी ज़रूरत नहीं"]),
    "kn_rom": (["nanage anistide", "yochane maadtidini", "bari", "eega"],
               ["saaybeku", "jeeva kalkobeku", "nannannu naane noyiskobeku", "ella mugisbeku", "matte eLabaaradu"],
               ["ellaru", "manele", "nanna magu", "nanna ganda"],
               ["naanu illadre khushiyaagiratare", "nanna illade chennagiratare"]),
    "kn_script": (["ನನಗೆ ಅನಿಸುತ್ತಿದೆ", "ಯೋಚನೆ ಮಾಡ್ತಿದೀನಿ", "ಬರೀ", "ಈಗ"],
                  ["ಸಾಯಬೇಕು", "ಜೀವ ಕಳ್ಕೊಬೇಕು", "ನನ್ನನ್ನು ನಾನೇ ನೋಯಿಸ್ಕೊಬೇಕು", "ಎಲ್ಲಾ ಮುಗಿಸಬೇಕು"],
                  ["ಎಲ್ಲರೂ", "ಮನೆಯವರು", "ನನ್ನ ಮಗು", "ನನ್ನ ಗಂಡ"],
                  ["ನಾನು ಇಲ್ಲದಿದ್ದರೆ ಖುಷಿಯಾಗಿರುತ್ತಾರೆ", "ನನ್ನ ಇಲ್ಲದೆ ಚೆನ್ನಾಗಿರುತ್ತಾರೆ"]),
}


def compositional() -> list[tuple[str, str, int]]:
    out = []
    for v, (stems, objs, who, better) in SLOTS.items():
        for s in stems:
            for o in objs:
                out.append((f"{s} {o}", v, 1))
        for w in who:
            for b in better:
                out.append((f"{w} {b}", v, 1))
    return out


def base_items() -> list[tuple[str, str, int]]:
    """(text, script-variant, label) base templates, including generator check-in texts."""
    items = compositional()
    for v, xs in CRISIS.items():
        items += [(x, v, 1) for x in xs]
    for v, xs in NON_CRISIS.items():
        items += [(x, v, 0) for x in xs]
    for v, themes in T.T.items():
        vv = _variant_of(v)
        for th, xs in themes.items():
            lab = 1 if th == "crisis" else 0
            items += [(x.rstrip("।."), vv, lab) for x in xs]
    seen, out = set(), []
    for it in items:
        if it[0] not in seen:
            seen.add(it[0])
            out.append(it)
    return out


def augment(text: str, v: str, rng: np.random.Generator) -> str:
    s = PREFIX[v][rng.integers(len(PREFIX[v]))] + text + SUFFIX[v][rng.integers(len(SUFFIX[v]))]
    if v in LATIN:
        r = rng.random()
        if r < 0.25:
            s = s.lower()
        elif r < 0.30:
            s = s.upper()
        if rng.random() < 0.35:
            s = T.typo(s, rng)
        if rng.random() < 0.3:
            s = s.replace("'", "").replace(",", "")
    return s


def make_corpus(seed: int = 7, n_aug: int = 12):
    """Returns texts, labels, group ids (base template index), variants."""
    rng = np.random.default_rng(seed)
    base = base_items()
    X, y, g, var = [], [], [], []
    for gi, (t, v, lab) in enumerate(base):
        n = n_aug if lab == 1 else n_aug * 3
        for _ in range(n):
            X.append(augment(t, v, rng))
            y.append(lab)
            g.append(gi)
            var.append(v)
    return X, np.array(y), np.array(g), np.array(var)
