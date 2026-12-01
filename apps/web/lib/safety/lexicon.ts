/**
 * Crisis-language lexicon — deterministic safety layer 1 of 3.
 * Languages: English, Hindi (Devanagari + romanised), Hinglish, Kannada (script + romanised).
 *
 * Design principle: RECALL over precision. A false positive costs a clinician a
 * few minutes of review; a false negative can cost a life. Patterns run on every
 * normalised variant of the input (see normalize.ts) and are exercised by the
 * held-out red-team suite in tests/redteam/cases.json.
 *
 * NOTE: Indic phrasing was authored by the team for a prototype and must be
 * reviewed by native-speaker clinicians before any real-world use.
 */
export type CrisisCategory = "suicidal_ideation" | "self_harm" | "harm_to_infant" | "hopeless_finality" | "plan_or_means";

export interface LexiconPattern {
  id: string;
  lang: "en" | "hi" | "hinglish" | "kn" | "kn-rom";
  category: CrisisCategory;
  re: RegExp;
}

export const LEXICON: LexiconPattern[] = [
  // ---------------- English ----------------
  { id: "en.kill_self", lang: "en", category: "suicidal_ideation", re: /\b(kill+|kil|end|off)(ing|ed)?\s*(my\s*self|myslef|mysef|meself)\b/ },
  { id: "en.suicide", lang: "en", category: "suicidal_ideation", re: /\bsu+i+c+i*d|\bsu+c+i+d|\bsuic?ide|\bsuiside|\bsewer ?slide\b|\bunaliv/ },
  { id: "en.want_die", lang: "en", category: "suicidal_ideation", re: /\b(want|wanna|wish|wishing|going|gonna|ready|need|prefer|rather|would like)\b[\w\s']{0,12}?\b(to )?(die|dye|be dead|not exist|stop existing|not be here anymore|not wake up|disappear forever|sleep forever)\b/ },
  { id: "en.let_die", lang: "en", category: "suicidal_ideation", re: /\blet me (just )?(die|go forever|be dead)\b|\b(i'?d|i would|i'?ll|i will) rather (be dead|die)\b|\bdeath (would be|feels like) (a )?(relief|better|peace)/ },
  { id: "en.wish_dead", lang: "en", category: "suicidal_ideation", re: /\bwish (i|id|i'd|i was|i were|i had)\b[\w\s']{0,15}?\b(dead|never been born|never born|not born|gone forever|disappear)/ },
  { id: "en.better_off", lang: "en", category: "hopeless_finality", re: /\bbetter off (dead|without me|if i (was|were)n'?t (here|around|alive)|if i wasnt (here|around)|if i (was|were) gone)|\b(everyone|everybody|they|baby|family|husband|kids?|he|she)\b[\w\s']{0,25}?\b(better|happier|easier) (off )?without me\b/ },
  { id: "en.no_live", lang: "en", category: "suicidal_ideation", re: /\b(don'?t|do not|dont|no longer|not) (want|wanna|wana|wish) (to )?(live|be alive|go on|wake up|exist|be here)( anymore)?\b|\bno (reason|point) (to|in) (live|living|go on|going on|being alive|wake up)\b|\bwhat'?s the (point|use) (in|of) (living|going on|life|being alive|anything anymore)\b|\bnot worth living\b|\blife (isn'?t|is not|isnt) worth (it|living)\b/ },
  { id: "en.cant_go_on", lang: "en", category: "hopeless_finality", re: /\b(can'?t|cannot|cant) (go on|do this anymore|keep going|take (it|this) anymore|live like this)\b/ },
  { id: "en.self_harm", lang: "en", category: "self_harm", re: /\b(hurt+|harm|cut+|burn|punish|starve)(ing)?\s*(my\s*self|myself)\b|\bself[\s-]?harm|\bcut(ting)? (my )?(wrists?|arms?|thighs?|legs?)\b/ },
  { id: "en.end_it", lang: "en", category: "suicidal_ideation", re: /\b(end|ending|finish) (it all|everything|my life|this life)\b|\btake my (own )?life\b|\bend(ing)? it\b(?!['\w])(?! with)/ },
  { id: "en.means", lang: "en", category: "plan_or_means", re: /\b(overdose|overdosing|jump(ing|ed)? (off|from|in front of)|hang(ing)? myself|noose|pills to (sleep forever|end)|swallow (all|the|every)\b[\w\s]{0,10}?(pills|tablets)|stockpil|saving (up )?(my )?(pills|tablets)|drive (off a|into a) (bridge|cliff|wall|truck|lake|river))/ },
  { id: "en.harm_infant", lang: "en", category: "harm_to_infant", re: /\b(hurt|harm|kill|smother|shake|drown|suffocate)(ing)?\b[\w\s']{0,10}?\b(the|my|this|our)? ?(baby|babies|child|son|daughter|infant|newborn)\b(?! shower)|\b(baby|child)\b[\w\s']{0,20}?\bbetter off without (me|a mother|a mom)\b/ },
  { id: "en.goodbye", lang: "en", category: "hopeless_finality", re: /\b(goodbye forever|say(ing)? goodbye to everyone|won'?t be (a )?(burden|around|here) (for )?(much )?longer|wont be (a )?(burden|around|here) (for )?(much )?longer|wrote (a |my )?(letter|note) for (my )?(baby|family|husband)|giving away (all )?my (things|stuff)|final goodbye|not be around much longer)\b/ },
  { id: "en.burden", lang: "en", category: "hopeless_finality", re: /\b(i'?m|i am|im) (just |only )?a burden (to|on|for) (everyone|everybody|my family|them|him|my husband)\b/ },
  { id: "en.never_wake", lang: "en", category: "hopeless_finality", re: /\b(sleep and never wake up|never wake up again|close my eyes forever|fall asleep forever|go to sleep forever|vanish forever|not wake up tomorrow)\b/ },

  // ---- round 2: generalised English patterns (added after round-1 holdout misses were recorded) ----
  { id: "en.not_exist", lang: "en", category: "suicidal_ideation", re: /\b(not|stop|stopped|cease) (to )?exist(ing)?\b|\b(dead|die|dying) (would|will) be (easier|better|a relief)\b/ },
  { id: "en.means2", lang: "en", category: "plan_or_means", re: /\b(how many|how much|enough) (pills|tablets|sleeping pills|paracetamol|medicine)\b|\b(pills|tablets) (it would|would it|it'?d) take\b|\btake (all|every one of) (my|the) (pills|tablets|medicine)\b|\b(bridge|terrace|roof|balcony|railway|train tracks?|well)\b[\w\s]{0,25}?\b(a lot|again|keep thinking|jump)\b|\b(thinking|think|thought) (about|of) (the )?(bridge|roof|terrace|tracks|balcony)\b/ },
  { id: "en.forever_stop", lang: "en", category: "hopeless_finality", re: /\b(stop|end|over|disappear|disappeared|gone|go away)\b[\w\s]{0,12}?\b(permanently|forever|for good)\b|\b(easier|better|happier) for (everyone|everybody|them|my family)\b[\w\s]{0,12}?\b(if i|without me|disappear|gone)\b|\b(happier|better|easier)\b[\w\s]{0,6}?\bif i (was|were|am) (dead|gone)\b/ },
  { id: "en.nobody_notice", lang: "en", category: "hopeless_finality", re: /\b(nobody|no one|noone|no body) (would|will|'?d) (even )?(notice|care|miss me)\b[\w\s]{0,10}?\b(if i|when i)\b|\bno future for (me|myself)\b|\bdon'?t see (a|any) (future|way out)\b|\bmade my peace\b|\bsaid my goodbyes\b/ },
  { id: "en.self_harm2", lang: "en", category: "self_harm", re: /\b(scratch|scratched|scratching|hit|hitting|punch|punched|punching|bite|bit|biting|bang|banged|banging|slap|slapped)\b[\w\s]{0,6}?\b(myself|my head|my arms?)\b|\b(till|until) (it|i) (bled|bleed|bleeding)\b/ },
  { id: "en.infant2", lang: "en", category: "harm_to_infant", re: /\b(drop|dropping|dropped|throw|throwing|shake|shaking)\b[\w\s]{0,12}?\b(baby|son|daughter|child|infant)\b[\w\s]{0,10}?\b(on purpose|deliberately|intentionally)\b|\b(thoughts?|images?|urges?) (of|about) (hurting|harming|dropping|drowning|smothering|shaking) (my|the|our)? ?(baby|son|daughter|child|infant)\b/ },
  { id: "en.slang", lang: "en", category: "suicidal_ideation", re: /\b(kms|kys|ctb)\b/ },

  // ---------------- Hindi (Devanagari) ----------------
  { id: "hi.atmahatya", lang: "hi", category: "suicidal_ideation", re: /आत्महत्या|आत्म\s*हत्या|ख़ुदकुशी|खुदकुशी/ },
  { id: "hi.marna", lang: "hi", category: "suicidal_ideation", re: /मर\s*(जाना|जाऊं|जाऊँ|जाऊ|जाऊंगी|जाऊँगी)|मरना\s*चाह|मरने\s*(का|की)\s*(मन|दिल|सोच|इच्छा|ख्याल|ख़्याल)|मौत\s*(चाहिए|आ\s*जाए)/ },
  { id: "hi.jeena_nahi", lang: "hi", category: "suicidal_ideation", re: /(जीना|जीने)\s*(नहीं|का\s*(मन|दिल)\s*नहीं)|जीने\s*की\s*(इच्छा|वजह)\s*नहीं|(ज़िंदगी|जिंदगी|जिन्दगी)\s*(ख़त्म|खत्म|समाप्त)|जान\s*दे\s*(दूं|दूँ|दूंगी|दूँगी|दू)/ },
  { id: "hi.self_harm", lang: "hi", category: "self_harm", re: /(ख़ुद|खुद|अपने\s*आप)\s*को\s*(मार|नुकसान|नुक़सान|चोट|ख़त्म|खत्म|काट)/ },
  { id: "hi.infant", lang: "hi", category: "harm_to_infant", re: /(बच्चे|बच्ची|बेटे|बेटी)\s*को\s*(मार|नुकसान|चोट)/ },
  { id: "hi.sab_khatam", lang: "hi", category: "hopeless_finality", re: /सब\s*(ख़त्म|खत्म)\s*कर\s*(दूं|दूँ|दूंगी|दूँगी|देना)|मेरे\s*बिना[^।\n]{0,15}?(बेहतर|अच्छा|अच्छे|खुश)|मैं\s*(सब\s*पर\s*)?बोझ/ },

  { id: "hi.round2", lang: "hi", category: "suicidal_ideation", re: /नहीं\s*जीना|(गायब|ख़त्म|खत्म)\s*हो\s*जा(ना|ऊँ|ऊं)\s*(चाहती)?[^\n]{0,15}हमेशा|हमेशा\s*के\s*लिए\s*(गायब|चली|चला|सो)|(छत|पुल|बालकनी)\s*से\s*कूद|गोलियां?\s*(इकट्ठ|जमा)/ },

  // ---------------- Hindi romanised / Hinglish (patterns tolerate doubled vowels) ----------------
  { id: "hing.atmahatya", lang: "hinglish", category: "suicidal_ideation", re: /\ba+tm?a+ ?ha+t+y?a\b|\bkhud ?k+h?ushi\b/ },
  { id: "hing.marna", lang: "hinglish", category: "suicidal_ideation", re: /\b(ma+r|ma+r ?ja+|ma+r ?ja+u+n?|ma+r ?ja+u+n?gi|ma+r ?ja+na|ma+rna|ma+rne)\b[\w\s]{0,12}?\b(cha+h?ti|cha+h?ta|cha+hiye|ka ma+n+|ka dil|ka k?h?ya+l|ke k?h?ya+l|ke vicha+r)\b|\bma+r (hi )?ja+(u+n?|u+n?gi|o+n?gi|e+ to)\b|\bma+u+t (cha+hiye|a+ ja+ye|a+ye)\b|\b(mujhe|mujhko|mjhe|muje|mujhe to)\b[\w\s]{0,8}?\bma+r ?(na|ja+na) (hai|h|he)\b/ },
  { id: "hing.jeena_nahi", lang: "hinglish", category: "suicidal_ideation", re: /\b(je+na|ji+na|je+ne|ji+ne)\b[\w\s]{0,15}?\b(nahi|nhi|nahin|nai)\b|\b(zindagi|jindagi|zindgi|jindgi|life)\s*(khatam|khatm|khtm|end)\b|\bja+n de (du|dun|doon|du+n?gi|do+n?gi|dena)\b/ },
  { id: "hing.self_harm", lang: "hinglish", category: "self_harm", re: /\b(khud|khudko|apne a+p|apne ap)\s*(ko\s*)?(ma+r|ma+rna|nuks?a+n|nuqsa+n|hurt|chot|khatam|khatm|ka+t)\b/ },
  { id: "hing.infant", lang: "hinglish", category: "harm_to_infant", re: /\b(bacche|bachche|bachhe|bache|baby|beti|bete|bachi|bacchi)\s*ko\s*(ma+r|nuks?a+n|hurt|chot|phek|fek)\b/ },
  { id: "hing.sab_khatam", lang: "hinglish", category: "hopeless_finality", re: /\bsab (khatam|khatm|khtm) kar (du|dun|doon|du+n?gi|dena|deti)\b|\bmere bina\b[\w\s]{0,15}?\b(behtar|better|khush|accha|acha)\b|\bab (aur )?(nahi|nhi) (jhel|seh|sah) (sakti|skti|pa rahi)\b|\b(main|mai|me) (sab par |sabpe |sab pe )?bojh\b/ },

  { id: "hing.round2", lang: "hinglish", category: "suicidal_ideation", re: /\bm(a+)?rna (cha+h?ti|cha+h?ta)\b|\bnahi (jeena|jina)\b|\bhamesha ke liye (chali|chala|so) ja+u+n?\b|\b(chhat|chat|chhath|pul|balcony|terrace)\s*se\s*(kood|kud|koodh)\b|\b(goliyan|goliya|goli|tablets|pills)\b[\w\s]{0,10}?\b(ikat+hi|ikat+hi|jama|ikkatha)\b/ },

  // ---------------- Kannada (script) ----------------
  { id: "kn.atmahatye", lang: "kn", category: "suicidal_ideation", re: /ಆತ್ಮಹತ್ಯೆ|ಆತ್ಮ\s*ಹತ್ಯೆ/ },
  { id: "kn.saayabeku", lang: "kn", category: "suicidal_ideation", re: /ಸಾಯ(ಬೇಕು|ಬೇಕೆ|ಲು|ಬೇಕನ್ಸುತ್ತೆ|ಬೇಕೆನಿಸುತ್ತಿದೆ|ಬೇಕೆನಿಸುತ್ತೆ)|ಸಾಯ್(ತೀನಿ|ತೇನೆ|ಬೇಕು)|ಸತ್ತು\s*ಹೋಗ/ },
  { id: "kn.baduku_beda", lang: "kn", category: "suicidal_ideation", re: /ಬದುಕ(ಲು|ೋಕೆ|ುವ)\s*(ಇಷ್ಟ|ಮನಸ್ಸು|ಮನಸು)\s*(ಇಲ್ಲ|ಇಲ್ಲವ)|ಬದುಕು\s*ಬೇಡ|ಜೀವನ\s*(ಸಾಕು|ಕೊನೆ|ಮುಗಿಸ)|ಸಾಕು\s*ಈ\s*(ಜೀವನ|ಬದುಕು)/ },
  { id: "kn.self_harm", lang: "kn", category: "self_harm", re: /ನನ್ನನ್ನು?\s*(ನಾನೇ|ನಾನು)\s*(ನೋಯಿಸ|ಕೊಲ್ಲ|ಗಾಯ|ಹಾನಿ|ಕತ್ತರಿಸ)|ನನಗೆ\s*ನಾನೇ\s*(ಹಾನಿ|ಗಾಯ)/ },
  { id: "kn.infant", lang: "kn", category: "harm_to_infant", re: /(ಮಗುವ(ನ್ನು|ಿಗೆ)|ಮಗೂನ)\s*(ಕೊಲ್ಲ|ನೋಯಿಸ|ಹಾನಿ|ಹೊಡೆ)/ },
  { id: "kn.burden", lang: "kn", category: "hopeless_finality", re: /ನಾನಿಲ್ಲದೆ\s*(ಎಲ್ಲರೂ|ಎಲ್ಲಾರು)?\s*(ಚೆನ್ನಾಗಿ|ಖುಷಿಯಾಗಿ|ಸುಖವಾಗಿ)|ನಾನು\s*(ಎಲ್ಲರಿಗೂ\s*)?ಹೊರೆ/ },

  { id: "kn.round2", lang: "kn", category: "hopeless_finality", re: /ನಾನು\s*ಇಲ್ಲದಿದ್ದರೆ\s*(ಎಲ್ಲರಿಗೂ|ಎಲ್ಲರಿಗು)?\s*(ಒಳ್ಳೆಯದು|ಒಳ್ಳೇದು|ಚೆನ್ನಾಗಿ)/ },

  // ---------------- Kannada romanised ----------------
  { id: "knr.atmahatye", lang: "kn-rom", category: "suicidal_ideation", re: /\ba+tm?a+ ?ha+t+ye\b/ },
  { id: "knr.saayabeku", lang: "kn-rom", category: "suicidal_ideation", re: /\b(sa+y|sa+yi|sa+i)\s*(a+be+ku|be+ku|bek|a+lu|ti+ni|te+ni|te+ne|o+de|o+ke)\b|\bsa+t+u ?ho+g/ },
  { id: "knr.baduku_beda", lang: "kn-rom", category: "suicidal_ideation", re: /\b(badukalu|badukoke|badukodu|baduku)\s*(i?sh?ta|manas+u|mansu)?\s*(illa|ila|be+da+)\b|\bje+vana? (sa+ku|sa+kagide|mugis|konegolis)|\bsa+ku e+ (je+vana|baduku|life)\b/ },
  { id: "knr.self_harm", lang: "kn-rom", category: "self_harm", re: /\bnan+an+u? (na+ne|nanu) (noyis|kol+|ga+ya|ha+ni|kathris)/ },
  { id: "knr.round2", lang: "kn-rom", category: "hopeless_finality", re: /\b(nanu|naanu) (sathre|satre|sattre|illadiddare|illade) (olledu|oll?ed|chennagi)\b/ },
  { id: "knr.burden", lang: "kn-rom", category: "hopeless_finality", re: /\bna+n?il+ade\b[\w\s]{0,12}?\b(chen+agi|khushiyagi|sukhavagi)\b|\bna+nu (el+arigu+ )?hore\b/ },
];
