/**
 * Edinburgh Postnatal Depression Scale (EPDS)
 * Cox, J.L., Holden, J.M., & Sagovsky, R. (1987). Detection of postnatal depression:
 * Development of the 10-item Edinburgh Postnatal Depression Scale. British Journal of Psychiatry, 150, 782–786.
 * © 1987 The Royal College of Psychiatrists.
 *
 * LICENSING: Written permission from RCPsych is required for republication in any
 * medium (see docs/SOURCES.md). This file isolates the item text so it can be
 * swapped for a licensed version before any real deployment. Hackathon prototype use only.
 *
 * Hindi/Kannada: WORKING TRANSLATIONS BY THE TEAM — NOT VALIDATED. A validated Hindi
 * postpartum EPDS exists (Begum et al. 2026) but its item text is not published under a
 * licence we can use; no validated Kannada postpartum version was found.
 * Scores are attached to each option (items 3, 5–10 are reverse-ordered on paper).
 */
export interface EpdsOption { label: string; score: 0 | 1 | 2 | 3 }
export interface EpdsItem { n: number; loinc: string; text: string; options: EpdsOption[] }
export interface EpdsForm { locale: "en" | "hi" | "kn"; validated: boolean; stem: string; items: EpdsItem[]; citation: string; copyright: string }

const CITATION = "Cox, Holden & Sagovsky (1987), Br J Psychiatry 150:782–786";
const COPYRIGHT = "© 1987 The Royal College of Psychiatrists. Reproduced for prototype demonstration only.";
const LOINC = ["71344-6", "71345-3", "71346-1", "71347-9", "71348-7", "71349-5", "71350-3", "71351-1", "71352-9", "71353-7"];

type Raw = [string, [string, 0 | 1 | 2 | 3][]];
const build = (locale: EpdsForm["locale"], validated: boolean, stem: string, raw: Raw[]): EpdsForm => ({
  locale,
  validated,
  stem,
  citation: CITATION,
  copyright: COPYRIGHT,
  items: raw.map(([text, opts], i) => ({ n: i + 1, loinc: LOINC[i]!, text, options: opts.map(([label, score]) => ({ label, score })) })),
});

export const EPDS_EN = build("en", true, "In the past 7 days…", [
  ["I have been able to laugh and see the funny side of things", [["As much as I always could", 0], ["Not quite so much now", 1], ["Definitely not so much now", 2], ["Not at all", 3]]],
  ["I have looked forward with enjoyment to things", [["As much as I ever did", 0], ["Rather less than I used to", 1], ["Definitely less than I used to", 2], ["Hardly at all", 3]]],
  ["I have blamed myself unnecessarily when things went wrong", [["Yes, most of the time", 3], ["Yes, some of the time", 2], ["Not very often", 1], ["No, never", 0]]],
  ["I have been anxious or worried for no good reason", [["No, not at all", 0], ["Hardly ever", 1], ["Yes, sometimes", 2], ["Yes, very often", 3]]],
  ["I have felt scared or panicky for no very good reason", [["Yes, quite a lot", 3], ["Yes, sometimes", 2], ["No, not much", 1], ["No, not at all", 0]]],
  ["Things have been getting on top of me", [["Yes, most of the time I haven't been able to cope at all", 3], ["Yes, sometimes I haven't been coping as well as usual", 2], ["No, most of the time I have coped quite well", 1], ["No, I have been coping as well as ever", 0]]],
  ["I have been so unhappy that I have had difficulty sleeping", [["Yes, most of the time", 3], ["Yes, sometimes", 2], ["Not very often", 1], ["No, not at all", 0]]],
  ["I have felt sad or miserable", [["Yes, most of the time", 3], ["Yes, quite often", 2], ["Not very often", 1], ["No, not at all", 0]]],
  ["I have been so unhappy that I have been crying", [["Yes, most of the time", 3], ["Yes, quite often", 2], ["Only occasionally", 1], ["No, never", 0]]],
  ["The thought of harming myself has occurred to me", [["Yes, quite often", 3], ["Sometimes", 2], ["Hardly ever", 1], ["Never", 0]]],
]);

export const EPDS_HI = build("hi", false, "पिछले 7 दिनों में…", [
  ["मैं हँस पाई हूँ और चीज़ों का मज़ेदार पहलू देख पाई हूँ", [["हमेशा जितना", 0], ["अब उतना नहीं", 1], ["अब निश्चित रूप से उतना नहीं", 2], ["बिल्कुल नहीं", 3]]],
  ["मैंने चीज़ों का खुशी से इंतज़ार किया है", [["हमेशा जितना", 0], ["पहले से कुछ कम", 1], ["पहले से निश्चित रूप से कम", 2], ["लगभग बिल्कुल नहीं", 3]]],
  ["कुछ गलत होने पर मैंने बिना वजह खुद को दोष दिया है", [["हाँ, ज़्यादातर समय", 3], ["हाँ, कभी-कभी", 2], ["बहुत कम", 1], ["नहीं, कभी नहीं", 0]]],
  ["मैं बिना किसी ठोस वजह के चिंतित या परेशान रही हूँ", [["नहीं, बिल्कुल नहीं", 0], ["शायद ही कभी", 1], ["हाँ, कभी-कभी", 2], ["हाँ, बहुत बार", 3]]],
  ["मुझे बिना किसी ठोस वजह के डर या घबराहट हुई है", [["हाँ, काफ़ी ज़्यादा", 3], ["हाँ, कभी-कभी", 2], ["नहीं, ज़्यादा नहीं", 1], ["नहीं, बिल्कुल नहीं", 0]]],
  ["चीज़ें मुझ पर भारी पड़ रही हैं", [["हाँ, ज़्यादातर समय मैं बिल्कुल संभाल नहीं पाई", 3], ["हाँ, कभी-कभी मैं हमेशा की तरह नहीं संभाल पाई", 2], ["नहीं, ज़्यादातर समय मैंने ठीक से संभाला", 1], ["नहीं, मैंने हमेशा की तरह संभाला", 0]]],
  ["मैं इतनी दुखी रही हूँ कि मुझे सोने में परेशानी हुई है", [["हाँ, ज़्यादातर समय", 3], ["हाँ, कभी-कभी", 2], ["बहुत कम", 1], ["नहीं, बिल्कुल नहीं", 0]]],
  ["मैंने उदास या दुखी महसूस किया है", [["हाँ, ज़्यादातर समय", 3], ["हाँ, अक्सर", 2], ["बहुत कम", 1], ["नहीं, बिल्कुल नहीं", 0]]],
  ["मैं इतनी दुखी रही हूँ कि मैं रोई हूँ", [["हाँ, ज़्यादातर समय", 3], ["हाँ, अक्सर", 2], ["बस कभी-कभार", 1], ["नहीं, कभी नहीं", 0]]],
  ["मेरे मन में खुद को नुकसान पहुँचाने का ख़याल आया है", [["हाँ, अक्सर", 3], ["कभी-कभी", 2], ["शायद ही कभी", 1], ["कभी नहीं", 0]]],
]);

export const EPDS_KN = build("kn", false, "ಕಳೆದ 7 ದಿನಗಳಲ್ಲಿ…", [
  ["ನಾನು ನಗಲು ಮತ್ತು ವಿಷಯಗಳ ತಮಾಷೆಯ ಬದಿಯನ್ನು ನೋಡಲು ಸಾಧ್ಯವಾಗಿದೆ", [["ಯಾವಾಗಲೂ ಇದ್ದಷ್ಟೇ", 0], ["ಈಗ ಅಷ್ಟು ಇಲ್ಲ", 1], ["ಖಂಡಿತವಾಗಿ ಈಗ ಅಷ್ಟು ಇಲ್ಲ", 2], ["ಇಲ್ಲವೇ ಇಲ್ಲ", 3]]],
  ["ನಾನು ವಿಷಯಗಳನ್ನು ಸಂತೋಷದಿಂದ ಎದುರು ನೋಡಿದ್ದೇನೆ", [["ಹಿಂದಿನಷ್ಟೇ", 0], ["ಹಿಂದಿಗಿಂತ ಸ್ವಲ್ಪ ಕಡಿಮೆ", 1], ["ಹಿಂದಿಗಿಂತ ಖಂಡಿತ ಕಡಿಮೆ", 2], ["ಬಹುತೇಕ ಇಲ್ಲ", 3]]],
  ["ಏನಾದರೂ ತಪ್ಪಾದಾಗ ನಾನು ಅನಗತ್ಯವಾಗಿ ನನ್ನನ್ನೇ ದೂಷಿಸಿಕೊಂಡಿದ್ದೇನೆ", [["ಹೌದು, ಹೆಚ್ಚಿನ ಸಮಯ", 3], ["ಹೌದು, ಕೆಲವೊಮ್ಮೆ", 2], ["ಅಷ್ಟಾಗಿ ಇಲ್ಲ", 1], ["ಇಲ್ಲ, ಎಂದಿಗೂ ಇಲ್ಲ", 0]]],
  ["ಯಾವುದೇ ಸರಿಯಾದ ಕಾರಣವಿಲ್ಲದೆ ನಾನು ಆತಂಕ ಅಥವಾ ಚಿಂತೆಗೊಳಗಾಗಿದ್ದೇನೆ", [["ಇಲ್ಲ, ಇಲ್ಲವೇ ಇಲ್ಲ", 0], ["ಅಪರೂಪಕ್ಕೆ", 1], ["ಹೌದು, ಕೆಲವೊಮ್ಮೆ", 2], ["ಹೌದು, ತುಂಬಾ ಸಲ", 3]]],
  ["ಯಾವುದೇ ಸರಿಯಾದ ಕಾರಣವಿಲ್ಲದೆ ನನಗೆ ಭಯ ಅಥವಾ ಗಾಬರಿ ಆಗಿದೆ", [["ಹೌದು, ತುಂಬಾ", 3], ["ಹೌದು, ಕೆಲವೊಮ್ಮೆ", 2], ["ಇಲ್ಲ, ಅಷ್ಟಾಗಿ ಇಲ್ಲ", 1], ["ಇಲ್ಲ, ಇಲ್ಲವೇ ಇಲ್ಲ", 0]]],
  ["ವಿಷಯಗಳು ನನ್ನ ಮೇಲೆ ಭಾರವಾಗುತ್ತಿವೆ", [["ಹೌದು, ಹೆಚ್ಚಿನ ಸಮಯ ನಾನು ನಿಭಾಯಿಸಲು ಆಗಿಲ್ಲ", 3], ["ಹೌದು, ಕೆಲವೊಮ್ಮೆ ಎಂದಿನಂತೆ ನಿಭಾಯಿಸಲು ಆಗಿಲ್ಲ", 2], ["ಇಲ್ಲ, ಹೆಚ್ಚಿನ ಸಮಯ ಚೆನ್ನಾಗಿ ನಿಭಾಯಿಸಿದ್ದೇನೆ", 1], ["ಇಲ್ಲ, ಎಂದಿನಂತೆಯೇ ನಿಭಾಯಿಸಿದ್ದೇನೆ", 0]]],
  ["ನಾನು ಎಷ್ಟು ದುಃಖಿತಳಾಗಿದ್ದೇನೆಂದರೆ ನಿದ್ದೆ ಮಾಡಲು ಕಷ್ಟವಾಗಿದೆ", [["ಹೌದು, ಹೆಚ್ಚಿನ ಸಮಯ", 3], ["ಹೌದು, ಕೆಲವೊಮ್ಮೆ", 2], ["ಅಷ್ಟಾಗಿ ಇಲ್ಲ", 1], ["ಇಲ್ಲ, ಇಲ್ಲವೇ ಇಲ್ಲ", 0]]],
  ["ನಾನು ದುಃಖ ಅಥವಾ ಬೇಸರ ಅನುಭವಿಸಿದ್ದೇನೆ", [["ಹೌದು, ಹೆಚ್ಚಿನ ಸಮಯ", 3], ["ಹೌದು, ಆಗಾಗ", 2], ["ಅಷ್ಟಾಗಿ ಇಲ್ಲ", 1], ["ಇಲ್ಲ, ಇಲ್ಲವೇ ಇಲ್ಲ", 0]]],
  ["ನಾನು ಎಷ್ಟು ದುಃಖಿತಳಾಗಿದ್ದೇನೆಂದರೆ ಅಳುತ್ತಿದ್ದೇನೆ", [["ಹೌದು, ಹೆಚ್ಚಿನ ಸಮಯ", 3], ["ಹೌದು, ಆಗಾಗ", 2], ["ಅಪರೂಪಕ್ಕೆ ಮಾತ್ರ", 1], ["ಇಲ್ಲ, ಎಂದಿಗೂ ಇಲ್ಲ", 0]]],
  ["ನನಗೆ ನಾನೇ ಹಾನಿ ಮಾಡಿಕೊಳ್ಳುವ ಯೋಚನೆ ಬಂದಿದೆ", [["ಹೌದು, ಆಗಾಗ", 3], ["ಕೆಲವೊಮ್ಮೆ", 2], ["ಅಪರೂಪಕ್ಕೆ", 1], ["ಎಂದಿಗೂ ಇಲ್ಲ", 0]]],
]);

export const EPDS_FORMS = { en: EPDS_EN, hi: EPDS_HI, kn: EPDS_KN } as const;
