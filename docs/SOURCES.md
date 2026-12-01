# MindMom AI — Sources Registry

All entries accessed **2026-12-01** unless noted. "Verified" means the page, PDF or API record was opened on that date and the quoted text was read there. Items marked **UNVERIFIED** must not appear in product copy, the pitch deck or the landing page until someone confirms them.

Verification routes used: publisher pages; Europe PMC REST API (`ebi.ac.uk/europepmc/webservices/rest`) for abstracts and open-access full text, because PubMed and PMC returned bot checks; Crossref API for bibliographic metadata; the NLM Clinical Table Search Service and the HL7 terminology server `tx.fhir.org` for LOINC and SNOMED, because loinc.org returned HTTP 403 to automated fetches; the GitHub and Hugging Face APIs for licences.

---

## 1. Epidemiology and burden

### 1.1 India: PPD prevalence
| Ref | Exact figure | Exact location of quote | URL |
|---|---|---|---|
| **Upadhyay RP, Chowdhury R, Salehi A, et al.** Postpartum depression in India: a systematic review and meta-analysis. *Bull World Health Organ* 2017;95(10):706–717C. doi:10.2471/BLT.17.192237. Licence CC BY 3.0 IGO. | "Thirty-eight studies involving 20 043 women were analysed." "The overall pooled estimate of the prevalence of postpartum depression was **22% (95% CI: 19–25)**." "The pooled prevalence was **19% (95% CI: 17–22)** when excluding 8 studies reporting postpartum depression within 2 weeks" | Abstract, *Findings* | https://pmc.ncbi.nlm.nih.gov/articles/PMC5689195/ · https://doi.org/10.2471/BLT.17.192237 |
| same | "highest in the southern region of the country (**26%; 95% CI: 19–32**)"; "The northern region of India had the lowest prevalence (**15%; 95% CI: 10–21**)." Abstract: differences by age, region and setting were "Small, but non-significant". | Results (regional subgroup) | same |
| Newer India-wide meta-analysis | **None verified.** A Mendeley dataset ("62 studies between 2015-23", 21,262 women) and a news report of a "~19%" 2020–24 meta-analysis appeared in search results, but neither the paper nor the pooled figure was opened. **UNVERIFIED, do not use.** | — | https://data.mendeley.com/datasets/kk2tjv46f6 (dataset record only) |

### 1.2 Global and LMIC
| Ref | Exact figure | Location | URL |
|---|---|---|---|
| **WHO**, Maternal mental health (Mental Health and Substance Use team page) | "Worldwide about **10%** of pregnant women and **13%** of women who have just given birth experience a mental disorder, primarily depression." "In developing countries this is even higher, i.e. **15.6%** during pregnancy and **19.8%** after child birth." "Suicide is an important cause of death among pregnant and post- partum women." "Prolonged or severe mental illness hampers the mother-infant attachment, breastfeeding and infant care." | Page body (no date shown) | https://www.who.int/teams/mental-health-and-substance-use/promotion-prevention/maternal-mental-health |
| **Fisher J, Cabral de Mello M, Patel V, et al.** Prevalence and determinants of common perinatal mental disorders in women in low- and lower-middle-income countries: a systematic review. *Bull World Health Organ* 2012;90:139G–149G. doi:10.2471/BLT.11.091850 (primary source for WHO's 15.6/19.8) | "Weighted mean prevalence was **15.6%** (95% CI 15.4–15.9) antenatally and **19.8%** (19.5–20.0) postnatally." Risk factors include socioeconomic disadvantage, unintended pregnancy, intimate partner violence, "having hostile in-laws", lack of partner support. | Abstract, *Findings* | https://pmc.ncbi.nlm.nih.gov/articles/PMC3302553/ |
| **Wang Z, Liu J, Shuai H, et al.** Mapping global prevalence of depression among postpartum women. *Transl Psychiatry* 2021;11:543. doi:10.1038/s41398-021-01663-6 | "A total of 565 studies from 80 different countries or regions"; "Postpartum depression was found in **17.22% (95% CI 16.00–18.51)**"; "one out of every five women experiences PPD" (authors' summary) | Abstract | https://pmc.ncbi.nlm.nih.gov/articles/PMC8528847/ |
| **Stein A, Pearson RM, Goodman SH, et al.** Effects of perinatal mental disorders on the fetus and child. *Lancet* 2014;384:1800–1819. doi:10.1016/S0140-6736(14)61277-0 | Qualitative: "Perinatal mental disorders are associated with increased risk of psychological and developmental disturbances in children. However, these disturbances are not inevitable." | Abstract (first sentences) | https://doi.org/10.1016/S0140-6736(14)61277-0 |

### 1.3 India: treatment gap and workforce
| Ref | Exact figure | Location | URL |
|---|---|---|---|
| **Gautham MS, Gururaj G, Varghese M, et al.** The National Mental Health Survey of India (2016): Prevalence, socio-demographic correlates and treatment gap of mental morbidity. *Int J Soc Psychiatry* 2020;66(4):361–372. doi:10.1177/0020764020907941 | NMHS 2015–16, 12 states, 34,802 interviews (MINI 6). "**Treatment gap for overall mental morbidity was 84.5%.**" Current prevalence of any mental morbidity 10.56%; "nearly 150 million individuals suffer from one or the other mental morbidity". | Abstract, *Results* / *Conclusion* | https://doi.org/10.1177/0020764020907941 |
| NMHS depression-specific gap (often quoted ~85%) | A FactChecker article reports "~85%" for common mental disorders. The NIMHANS primary report was **not opened → UNVERIFIED**; use the 84.5% overall figure instead. | — | https://factchecker.in/83-with-mental-health-disorders-in-india-did-not-receive-adequate-treatment |
| **WHO (India)**, "India's ASHA workers win Global Health Leaders Award", 23 May 2022 | ASHAs "are the **more than one million** accredited female health workers in India." | Page body | https://www.who.int/india/india-asha-workers |
| NHM/NHSRC official ASHA count | The NHM MIS PDFs (nhm.gov.in) redirected to a 404 and the NHSRC *Annual ASHA Update 2020-21* PDF reset the connection. A search snippet attributes "9,83,032 ASHAs in position" (2020-21) to NHSRC, but it was **not opened → UNVERIFIED**. Use the WHO "more than one million" wording. | — | https://www.nhsrcindia.org/sites/default/files/2022-03/Annual%20ASHA%20Update-2020-21.pdf (not reachable) |

### 1.4 Landing-safe stats (use these exact phrasings)
| # | Animated number | Safest phrasing | Source |
|---|---|---|---|
| 1 | **1 in 5** (22%) | "About 1 in 5 mothers in India experience postpartum depression." Footnote: pooled 22% (95% CI 19–25%), 38 studies, 20,043 women. | Upadhyay 2017, https://pmc.ncbi.nlm.nih.gov/articles/PMC5689195/ |
| 2 | **13%** | "Worldwide, about 13% of women who have just given birth experience a mental disorder, mainly depression." | WHO, https://www.who.int/teams/mental-health-and-substance-use/promotion-prevention/maternal-mental-health |
| 3 | **19.8%** | "In lower-income countries, nearly 1 in 5 new mothers (19.8%) experience a common mental disorder." | Fisher 2012 / WHO page, https://pmc.ncbi.nlm.nih.gov/articles/PMC3302553/ |
| 4 | **84.5%** | "In India, 84.5% of people living with a mental health condition did not receive treatment (National Mental Health Survey 2015–16)." Do **not** say "84.5% of mothers". | Gautham 2020, https://doi.org/10.1177/0020764020907941 |
| 5 | **1,000,000+** | "More than one million ASHA workers already reach India's mothers at home." | WHO India 2022, https://www.who.int/india/india-asha-workers |
| 6 | **17%** (optional) | "Globally, an estimated 17% of mothers experience postpartum depression (565 studies, 80 countries)." | Wang 2021, https://pmc.ncbi.nlm.nih.gov/articles/PMC8528847/ |

Rules: always show the footnote or source on hover/tap; never combine figures from different studies into one number; prefer the word "about".

---

## 2. EPDS

| Item | Finding | URL |
|---|---|---|
| Citation | **Cox JL, Holden JM, Sagovsky R.** Detection of postnatal depression. Development of the 10-item Edinburgh Postnatal Depression Scale. *Br J Psychiatry* 1987;150(6):782–786. doi:10.1192/bjp.150.6.782. PMID 3651732. Validated on 84 mothers; "can be completed in about 5 minutes". | https://doi.org/10.1192/bjp.150.6.782 |
| **Copyright / permission** | **Not freely reproducible in software.** CamCOPS (University of Cambridge) documents: "Copyright Royal College of Psychiatrists." "Permission refused for full embedding in CamCOPS (personal communication, RCPsych to Rudolf Cardinal, 2013-08-06)." It quotes the RCPsych condition: "Written permission must be obtained from the Royal College of Psychiatrists for copying and distribution to others or for republication (in print, online or by any other medium)." Search results show older printed copies with "may be photocopied by individual researchers or clinicians for their own use without seeking permission" (individual use only). **Conclusion:** the common "free with citation" belief does not cover an app. Before any real deployment, request written permission from RCPsych (permissions). For the hackathon demo, keep item text in a separately licensed content file referenced by LOINC code, and add an on-screen credit "EPDS © Royal College of Psychiatrists; Cox, Holden & Sagovsky 1987". | https://camcops.readthedocs.io/en/latest/tasks/epds.html |
| Cut-offs | The 2026 Hindi validation paper states: "The original EPDS validation recommended a cut-off of ≥13 for probable depression, although subsequent international studies have reported optimal thresholds ranging from 9 to 13". **Levis B et al., BMJ 2020;371:m4022** (IPD meta-analysis, 58 studies, 15,557 participants): "Combined sensitivity and specificity was maximised at a cut-off value of **11 or higher**". With semi-structured interviews, sens/spec were 0.85/0.84 at **≥10**, 0.81/0.88 at ≥11 and 0.66/0.95 at **≥13**. "Lower cut-off values could be used if the intention is to avoid false negatives". **Our convention:** ≥10 = "possible" (review), ≥13 = "probable" (priority). **Item 10** (self-harm thoughts, LOINC 71353-7): any non-zero answer triggers the safety pathway regardless of total score. This is our product rule; it is clinically conservative but not a quoted guideline. | https://doi.org/10.1136/bmj.m4022 |

### 2.1 Hindi and Kannada translations: conclusion
| Language | Peer-reviewed validation | Item text public? Licence? |
|---|---|---|
| **Hindi (postpartum)** | **Begum R, Solanki V, Basera D, Dabar D, Halder A, Sutar RF.** Validation of the Hindi version of the EPDS: translation, cross-cultural adaptation, and psychometric evaluation in postpartum mothers. *Indian J Psychiatry* 2026;68(9):791–797. doi:10.4103/indianjpsychiatry_147_26 (PMC13623259). n=181, 48 h–7 days postpartum, psychiatrist diagnosis; α=0.859, AUC 0.912, cut-off ≥9 → sens 70.2%, spec 91.8%. | Article is **CC BY-NC-ND 4.0**. The full text (Europe PMC XML) contains **no Devanagari item text** and the record says it has no supplement. **Item text is not published there**, and NoDerivatives/NonCommercial would restrict reuse anyway. |
| Hindi (antenatal) | **Joshi U, Lyngdoh T, Shidhaye R.** *Asian J Psychiatr* 2020;48:101919. doi:10.1016/j.ajp.2019.101919. n=100, Sehore (MP), PHQ-9 reference; optimal 9/10, sens 65.38%, spec 79.73%, AUC 0.7346. | Full text not opened → item-text availability **UNVERIFIED**. |
| Hindi (perinatal, six measures) | **Fellmeth G, et al.** *BMJ Open* 2026;16:e111111. doi:10.1136/bmjopen-2025-111111. Hindi EPDS among six measures, n=443 analysed, Kangra (HP). The EPDS was *not* among the best-performing measures for perinatal women (GAD-7 and SASS had the highest AUROC). | Licence CC BY-NC (Europe PMC metadata). Item text not checked. |
| **Kannada** | **No Kannada *postnatal* EPDS validation located.** **Fernandes MC, Srinivasan K, Stein AL, et al.** *Arch Womens Ment Health* 2011;14:209–216. doi:10.1007/s00737-010-0190-2 validated the EPDS **prenatally** in rural Karnataka (n=194, 3rd trimester, structured DSM-IV interview): cut-off ≥13, sens 100%, spec 84.90%, AUC 0.95. The abstract does not name the language; secondary sources say Kannada (**language UNVERIFIED**). The 2026 Hindi paper lists Kannada among "validated" versions without a citation. | No public, licensed Kannada item text found. |

**Conclusion:** A peer-reviewed postpartum **Hindi** validation exists (Begum 2026), but its item wording is not published and the article licence forbids derivatives. A Karnataka antenatal validation (Fernandes 2011) exists, but no postpartum Kannada validation and no licensed Kannada item text were found. **MindMom must not claim a "validated Hindi/Kannada EPDS"** unless it obtains (a) RCPsych permission for the scale and translation, and (b) the validated translation from the study authors with permission. Until then, label in-app Hindi and Kannada wording as "working translation — not validated" and use it in demo mode only.

---

## 3. LOINC (EPDS)

Verified via the NLM Clinical Table Search Service (LOINC mirror) and cross-checked for 71354-5, 99046-5 and 71353-7 on `tx.fhir.org` (**LOINC 2.83**). loinc.org returned HTTP 403 to automated fetch.
- Mirror query: https://clinicaltables.nlm.nih.gov/api/loinc_items/v3/search?terms=Edinburgh%20Postnatal&df=LOINC_NUM,LONG_COMMON_NAME&ef=AnswerLists
- Canonical pages (for humans): https://loinc.org/71354-5 · https://loinc.org/99046-5

| Item | LOINC | Long common name | Answer list |
|---|---|---|---|
| Panel | **71354-5** | Edinburgh Postnatal Depression Scale [EPDS] | — |
| Total | **99046-5** | Total score [EPDS] | — |
| 1 | 71344-6 | I have been able to laugh and see the funny side of things in the past 7 days [EPDS] | LL2076-9 |
| 2 | 71345-3 | I have looked forward with enjoyment to things in the past 7 days [EPDS] | LL2077-7 |
| 3 | 71346-1 | I have blamed myself unnecessarily when things went wrong in the past 7 days [EPDS] | LL2078-5 |
| 4 | 71347-9 | I have been anxious or worried for no good reason in the past 7 days [EPDS] | LL2079-3 |
| 5 | 71348-7 | I have felt scared or panicky for no very good reason in the past 7 days [EPDS] | LL2080-1 |
| 6 | 71349-5 | Things have been getting on top of me in the past 7 days [EPDS] | LL2081-9 |
| 7 | 71350-3 | I have been so unhappy that I have had difficulty sleeping in the past 7 days [EPDS] | LL2082-7 |
| 8 | 71351-1 | I have felt sad or miserable in the past 7 days [EPDS] | LL2083-5 |
| 9 | 71352-9 | I have been so unhappy that I have been crying in the past 7 days [EPDS] | LL2084-3 |
| 10 | 71353-7 | The thought of harming myself has occurred to me in the past 7 days [EPDS] | LL2085-0 |

Answer lists are named "Edinburgh Postnatal Depression-1" … "-10". LA codes for each list come from the same API (for example, LL2076-9 = LA18376-6, LA18377-4, LA18378-2, LA6568-5). Note: the mirror returned `Score: null` for every answer, so **0–3 scoring must be implemented by us**, including the items whose scoring is reversed. Long names contain the item stems, so the EPDS copyright note in §2 still applies.

---

## 4. FHIR R4, terminology, ABDM
| Resource / item | URL | Status |
|---|---|---|
| RiskAssessment | https://hl7.org/fhir/R4/riskassessment.html | HTTP 200 |
| Flag | https://hl7.org/fhir/R4/flag.html | 200 |
| Questionnaire | https://hl7.org/fhir/R4/questionnaire.html | 200 |
| QuestionnaireResponse | https://hl7.org/fhir/R4/questionnaireresponse.html | 200 |
| Consent | https://hl7.org/fhir/R4/consent.html | 200 |
| ServiceRequest | https://hl7.org/fhir/R4/servicerequest.html | 200 |
| Communication | https://hl7.org/fhir/R4/communication.html | 200 |
| SNOMED CT **58703003** "Postpartum depression" (active, International Edition 2026-07-01) | https://tx.fhir.org/r4/CodeSystem/$lookup?system=http://snomed.info/sct&code=58703003 | Verified. SNOMED CT use in India is under the national release licence; affiliate licence terms not checked. |
| ABDM FHIR IG (NRCeS) — "FHIR Implementation Guide for ABDM **v6.5.0**" | https://nrces.in/ndhm/fhir/r4/index.html | 200, title read |

---

## 5. Helplines
| Service | Verified facts | Source |
|---|---|---|
| **Tele-MANAS** | DGHS: "The public can access the Tele MANAS helpline by dialing toll-free helpline number **1800-89-14416**", plus short code **14416**. Describes "24X7 tele-mental health services". Announced in the Union Budget 2022. | https://dghs.mohfw.gov.in/national-mental-health-programme.php |
| | "Tele-MANAS services are available in **20 languages**"; "more than 18 lakh calls have been handled by 53 Tele MANAS Cells … across 36 states and union territories" (All India Radio, 7 Feb 2025). Policy Edge (6 Feb 2026, citing a Lok Sabha reply): "India's 24/7 toll-free mental health helpline", "now available in 20 languages". | https://www.newsonair.gov.in/over-18-lakh-calls-handled-by-tele-manas-73-crore-abha-ids-created-govt · https://www.policyedge.in/p/lok-sabha-q-and-a-tele-manas-surpasses |
| | Official portal https://telemanas.mohfw.gov.in/home failed TLS verification ("unable to verify the first certificate"), so it was **not read**. Whether **Kannada** is offered on calls is **UNVERIFIED** (the list of 20 languages was not obtained from an official page). | — |
| **112 (ERSS)** | MHA Office Memorandum F.No.15011/03/2023-WS (March 2023): "Government of India has notified 112 as a pan-India, single, internationally recognized number for various emergencies such as police, fire, ambulance, etc. … accessible through calls, SMS, e-mail, panic button and the 112 India mobile app. This emergency service has now been operationalized in all States/UTs." Annexure poster: "SERVICE COVERAGE ALL 36 STATES / UTs". "24x7" is **not stated** in this document. | https://mospi.gov.in/sites/default/files/announcements/Awareness%20of%20National%20emegency.....pdf?download=1 (112.gov.in failed with a self-signed certificate) |

**Discrepancy:** the brief's "1-800-891-4416" and DGHS's "1800-89-14416" are the **same 11 digits (18008914416)** grouped differently. In the UI, display **"14416"** first and **"1800-89-14416"** second (the DGHS format). `tel:` links: `tel:14416`, `tel:18008914416`, `tel:112`.

---

## 6. Law and regulation
| Instrument | Verified provisions | URL |
|---|---|---|
| **Digital Personal Data Protection Act, 2023 (No. 22 of 2023)**, Gazette 11 Aug 2023 | s.2(f) "child" = not completed 18 years · **s.4** grounds (consent or legitimate use) · **s.5** notice · **s.6** consent: "free, specific, informed, unconditional and unambiguous with a clear affirmative action", must be "limited to such personal data as is necessary". Its illustration is a *telemedicine app* whose contact-list consent is invalid. s.6(3) the request must be offered "in English or any language specified in the Eighth Schedule". s.6(4) withdrawal "with the ease … comparable to the ease with which such consent was given". s.6(7)–(9) Consent Managers · **s.7(f)** legitimate use "for responding to a medical emergency involving a threat to the life or immediate threat to the health of the Data Principal or any other individual" · **s.8(5)** reasonable security safeguards; **s.8(6)** breach intimation "to the Board and each affected Data Principal"; **s.8(7)** erase on withdrawal or when the purpose is served; s.8(9) DPO/contact; s.8(10) grievance mechanism · **s.9(1)** verifiable parental consent for a child; s.9(2) no detrimental processing; s.9(3) no tracking or behavioural monitoring of children; s.9(4) exemptions as prescribed · **s.10** Significant Data Fiduciary: DPO based in India, independent data auditor, periodic DPIA · **s.11** access; **s.12** correction and erasure; **s.13** grievance; **s.14** nominate · **s.16** cross-border: Government "may, by notification, restrict the transfer" (a negative-list model) · **Schedule** penalties: up to ₹250 crore (s.8(5) safeguards), ₹200 crore (breach notice; children), ₹150 crore (SDF), ₹50 crore (other). | Gazette copy: https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf · India Code: https://www.indiacode.nic.in/bitstream/123456789/22037/2/a2023-22.pdf (returned an edge error on 2026-12-01) |
| **DPDP Rules, 2025**: G.S.R. 846(E), Gazette dated **13 Nov 2025** (PIB says "notified on 14 November 2025") | Rule 1: Rules 1, 2, 17–21 in force on publication; **Rule 4 (Consent Managers) after 1 year**; **Rules 3, 5–16, 22, 23 after 18 months** (≈ May 2027; so at 2026-12-01 most obligations are **not yet in force**). Rule 6(1)(e): retain logs "for a period of one year". **Rule 7(2): breach report to the Board "without delay" and in detail "within seventy-two hours"**. Rule 8(2): 48-hour warning before erasure on inactivity; Rule 8(3): keep processing logs ≥1 year. Rule 10: verifiable parental consent. **Rule 12 + Fourth Schedule Part A item 1**: s.9(1) and s.9(3) do not apply to "a clinical establishment, mental health establishment or healthcare professional" where "Processing is restricted to provision of health services to the child … to the extent necessary for the protection of her health". Rule 13: annual DPIA and audit for SDFs, plus possible data localisation. Rule 15: transfers outside India are subject to "such requirements as the Central Government may, by general or special order, specify". PIB: rights requests answered within 90 days. | https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf · PIB explainer (17 Nov 2025): https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf |
| **GDPR (EU) 2016/679** | Art. 9(1) special categories incl. health "shall be prohibited"; 9(2)(a) "explicit consent … for one or more specified purposes". Art. 8 (child consent), Art. 17 (erasure), Art. 25 (data protection by design and by default), Art. 33 (breach notification to the authority, 72 h), Art. 35 (DPIA), Art. 44 (transfers). | https://gdpr-info.eu/art-9-gdpr/ · …/art-25-gdpr/ · …/art-33-gdpr/ · …/art-35-gdpr/ · …/art-8-gdpr/ · …/art-17-gdpr/ · …/art-44-gdpr/ · official: https://eur-lex.europa.eu/eli/reg/2016/679/oj |
| **HIPAA** (US; benchmark only) | Security Rule §164.312: access control incl. "Unique user identification (Required)", "Automatic logoff (Addressable)", "Encryption and decryption (Addressable)"; "Audit controls"; integrity; transmission security. Breach §164.404: notify individuals "without unreasonable delay and in no case later than 60 calendar days after discovery". Privacy Rule §164.502(b) minimum necessary; §164.514 de-identification; §164.524 access; §164.528 accounting of disclosures. (hhs.gov returned 403; eCFR used.) | https://www.ecfr.gov/current/title-45/section-164.312 · https://www.ecfr.gov/current/title-45/section-164.404 · https://www.ecfr.gov/current/title-45/section-164.502 · https://www.ecfr.gov/current/title-45/section-164.514 · https://www.ecfr.gov/current/title-45/section-164.524 |
| **ICMR National Ethical Guidelines for Biomedical and Health Research Involving Human Participants, 2017** | §3.7 CTRI: "Registration with CTRI is voluntary for other biomedical and health research"; §3.7.1 observational and behavioural studies "may be registered prospectively with the CTRI". §6 Vulnerability lists "women in special situations (pregnant or lactating women…)", "children (up to 18 years)", and people "afflicted with mental illness". §6.8 research involving people with mental illness. | https://ethics.ncdirindia.org/asset/pdf/ICMR_National_Ethical_Guidelines.pdf |
| **CTRI** | Registry portal | https://ctri.nic.in/ |
| WCAG 2.2 | 1.4.3 contrast (minimum); 1.4.11 non-text contrast | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html · https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html |

Not verified (flag for counsel): Mental Healthcare Act 2017 confidentiality provisions; medical-record retention periods under Indian Medical Council regulations; ABDM Health Data Management Policy specifics.

---

## 7. Algorithms and literature behind the synthetic generator
| Ref | Use | URL |
|---|---|---|
| **Adams RP, MacKay DJC.** Bayesian Online Changepoint Detection. arXiv:0710.3742 (19 Oct 2007) | BOCPD on daily signals | https://arxiv.org/abs/0710.3742 |
| **Page ES.** Continuous inspection schemes. *Biometrika* 1954;41(1–2):100–115. doi:10.1093/biomet/41.1-2.100 | CUSUM drift detector | https://doi.org/10.1093/biomet/41.1-2.100 |
| **Lundberg S, Lee S-I.** A Unified Approach to Interpreting Model Predictions. arXiv:1705.07874 (NeurIPS 2017) | SHAP explanations | https://arxiv.org/abs/1705.07874 |
| **Niculescu-Mizil A, Caruana R.** Predicting good probabilities with supervised learning. *ICML 2005*, 625–632. doi:10.1145/1102351.1102430 | Probability calibration (Platt / isotonic) | https://doi.org/10.1145/1102351.1102430 |
| **Cummins N, Scherer S, Krajewski J, Schnieder S, Epps J, Quatieri TF.** A review of depression and suicide risk assessment using speech analysis. *Speech Commun* 2015;71:10–49. doi:10.1016/j.specom.2015.03.004 | Justifies prosodic features (F0, energy, rate, pauses) as candidate markers | https://doi.org/10.1016/j.specom.2015.03.004 |
| **Rude S, Gortner E-M, Pennebaker J.** Language use of depressed and depression-vulnerable college students. *Cogn Emot* 2004;18(8):1121–1133. doi:10.1080/02699930441000030 | First-person singular and negative-emotion words (English, US students: limited transfer to Hindi/Kannada) | https://doi.org/10.1080/02699930441000030 |
| **Sobol M, Błachnio A, Meisner M, et al.** Sleep, circadian activity patterns and postpartum depression: a systematic review and meta-analysis of actigraphy studies. *J Sleep Res* 2024;33:e14116. doi:10.1111/jsr.14116 | "total sleep at night was most strongly linked with postpartum depression" (19 publications) | https://doi.org/10.1111/jsr.14116 |
| **Buderer NM.** Statistical methodology: I. Incorporating the prevalence of disease into the sample size calculation for sensitivity and specificity. *Acad Emerg Med* 1996;3(9):895–900. doi:10.1111/j.1553-2712.1996.tb03538.x | Pilot sample size | https://doi.org/10.1111/j.1553-2712.1996.tb03538.x |
| **Cohen JF, Korevaar DA, Altman DG, et al.** STARD 2015 guidelines for reporting diagnostic accuracy studies: explanation and elaboration. *BMJ Open* 2016;6:e012799 (citation as listed in Begum 2026's reference list; not opened separately) | Pilot reporting standard | https://doi.org/10.1136/bmjopen-2016-012799 |
| **Szajna A, et al.** Feasibility and acceptability of a CHW-administered behavioral activation intervention for PPD: single-arm pilot from India. *Front Psychiatry* 2024;15:1284674 | ASHA-delivered PPD work in Belagavi, Karnataka (precedent) | https://doi.org/10.3389/fpsyt.2024.1284674 |

**Generator honesty rule:** these papers support the *direction* of an association (e.g. shorter night sleep ↔ PPD; flatter prosody ↔ depression; more "I" and negative words ↔ depression). They do **not** support specific effect sizes in Indian postpartum women. All synthetic effect sizes are our assumptions and must be labelled as such (see BIAS_SAFETY_REVIEW R4).

---

## 8. Software, model, font and dataset licences
| Component | Licence (verified) | Source |
|---|---|---|
| sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 | **Apache-2.0** (HF tag `license:apache-2.0`) | https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 |
| LightGBM | **MIT** (repo now `lightgbm-org/LightGBM`) | https://github.com/lightgbm-org/LightGBM/blob/main/LICENSE |
| SHAP | **MIT** | https://github.com/shap/shap/blob/main/LICENSE |
| Meyda | **MIT** | https://github.com/meyda/meyda/blob/main/LICENSE.md |
| openSMILE | **audEERING Research License**, free only "for any non-commercial purpose"; commercial use is restricted (GitHub reports NOASSERTION). **We skip it**: a hackathon entry aimed at a deployable product shouldn't depend on a non-commercial licence. Meyda (MIT, in-browser) computes features on the device. | https://github.com/audeering/opensmile/blob/master/LICENSE |
| HAPI FHIR | **Apache-2.0** | https://github.com/hapifhir/hapi-fhir/blob/master/LICENSE.txt |
| Instrument Serif | **OFL-1.1** | https://github.com/Instrument/instrument-serif/blob/main/OFL.txt |
| Fraunces | **OFL-1.1** | https://github.com/undercasetype/Fraunces/blob/master/OFL.txt |
| Geist | **OFL-1.1** | https://github.com/vercel/geist-font/blob/main/LICENSE.txt |
| Inter Tight | **OFL-1.1** ("Copyright 2022 The Inter Project Authors") | https://raw.githubusercontent.com/google/fonts/main/ofl/intertight/OFL.txt |
| Noto Sans Devanagari / Kannada | **OFL-1.1** | https://github.com/notofonts/devanagari/blob/main/OFL.txt · https://github.com/notofonts/kannada/blob/main/OFL.txt |
| **RAVDESS** (acted emotional speech, North American English) | **CC BY-NC-SA 4.0** (Zenodo record 1188976). Non-commercial only. | https://zenodo.org/records/1188976 |
| **CREMA-D** (acted emotional speech, English) | **ODbL 1.0** (database) + **DbCL 1.0** (contents), per LICENSE.txt | https://github.com/CheyneyComputerScience/CREMA-D/blob/master/LICENSE.txt |
| Text-depression proxy datasets | **None verified with a clear licence on 2026-12-01.** Use synthetic text only. | — |

Proxy-data disclaimer (put in the model card): RAVDESS and CREMA-D are *acted emotion* corpora in English. They are **not** depression corpora, **not** postpartum and **not** Indian-language. They may be used only to sanity-check the feature pipeline, never to claim detection performance.

---

## 9. Design references (see DESIGN_NOTES.md)
Apple HIG: sheets, motion, typography, onboarding, privacy, charts, dark mode (https://developer.apple.com/design/human-interface-guidelines/…) · Linear UI redesign (https://linear.app/now/how-we-redesigned-the-linear-ui) · Awwwards health listing and HEVA Health / Roveia Health / Bevel Health pages · Headspace rebrand (It's Nice That) and Figma story · MDN `prefers-reduced-motion`.
