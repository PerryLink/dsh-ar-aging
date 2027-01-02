# dsh-ar-aging

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness के लिए पूरी तरह ऑफ़लाइन प्राप्य खाते एजिंग प्लगइन: चालान तिथि से पाँच निश्चित एजिंग बकेट, देय तिथि से अतिदेय स्थिति, ग्राहक सारांश और शीर्ष अतिदेय रैंकिंग की गणना करता है और SHA-256 सत्यापित CSV निर्यात करता है।**

![dsh-ar-aging tool result card in DeepSeek Harness Web UI](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **2,990** (2026-11-02 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-ar-aging); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## अवलोकन

`dsh-ar-aging` तीन टूल का उपयोग करके एकल-मुद्रा प्राप्य खाते CSV लेज़र (≤ 20 MB) को पूरी तरह ऑफ़लाइन प्रोसेस करता है। यह चालान-तिथि एजिंग (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) को देय-तिथि चूक (`due_date < as_of`) से अलग करता है, शीर्ष अतिदेय ग्राहकों को रैंक करता है और बिना नेटवर्क कॉल, मॉडल कॉल या स्रोत फ़ाइलों को बदले सारांश या विस्तृत CSV निर्यात करता है।

> **स्थिति सूचना**: वर्तमान में `alpha` है और केवल सार्वजनिक सिंथेटिक फ़िक्स्चर पर सत्यापित है; इसमें कोई ग्राहक डेटा नहीं है और न ही यह उत्पादन या ऑडिट-राय का दावा करता है।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. पंजीकरण सत्यापित करें और गोल्डन क्विकस्टार्ट फ़िक्स्चर चलाएँ:

```sh
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. अपने लेज़र के साथ एजेंट को प्रॉम्प्ट करें:

```text
Generate an AR aging report as of 2026-06-30 with five buckets, customer summary, and top overdue customers, then export CSV.
```

![dsh-ar-aging quickstart output](docs/assets/quickstart.png)

अनइंस्टॉल करने के लिए `dsh plugin --profile <profile> remove dsh-ar-aging` चलाएँ।

## मुख्य क्षमताएँ

- **दोहरी-घड़ी पाँच-बकेट एजिंग**: `invoice_date` से `0-30`, `31-60`, `61-90`, `91-180` और `180+` बकेट में आयु की गणना करता है, जबकि अतिदेय स्थिति की गणना सख्ती से `due_date < as_of` से करता है।
- **ग्राहक सारांश और शीर्ष अतिदेय**: बकाया शेष के अनुसार ग्राहकों को क्रमबद्ध करता है और शीर्ष अतिदेय खातों को रैंक करता है (`top_n` डिफ़ॉल्ट `5`, सीमा `1–50`)।
- **दोहरे CSV निर्यात लेआउट**: `sha256` डाइजेस्ट के साथ `layout=summary` (`TOTAL` पंक्ति सहित ग्राहक × बकेट मैट्रिक्स) और `layout=detail` (प्रति खुले चालान एक पंक्ति) का समर्थन करता है।
- **शून्य निर्भरता और कार्रवाई योग्य त्रुटियाँ**: RFC 4180 CSV, चीनी हेडर उपनाम, GBK फ़ॉलबैक और अगले चरण के मार्गदर्शन के साथ संरचित त्रुटि कोड (`E_AR_XXX`) का समर्थन करता है।

## यह कैसे काम करता है

![dsh-ar-aging architecture diagram](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` CSV हेडर, एकल-मुद्रा अखंडता और पूर्णांक-सेंट राशियों को मान्य करता है (5-पंक्ति पूर्वावलोकन लौटाता है)। `ar_aging` स्पष्ट `as_of` तिथि के विरुद्ध एजिंग बकेट और अतिदेय अनुपात का मूल्यांकन करता है (निपटाए गए चालानों को छोड़कर)। `ar_export` परिणामी CSV को `$DSH_HOME/dsh-ar-aging/exports/` में लिखता है।

## कमांड, टूल और UI

| टूल | जोखिम | उद्देश्य |
|---|---|---|
| `ar_ingest` | R0 केवल-पठन | AR CSV लेज़र को मान्य और सामान्यीकृत करता है, कुल और 5-पंक्ति पूर्वावलोकन लौटाता है |
| `ar_aging` | R0 केवल-पठन | पाँच एजिंग बकेट, ग्राहक कुल, अतिदेय अनुपात और शीर्ष अतिदेय सूची की गणना करता है |
| `ar_export` | R1 स्थानीय लेखन | स्थानीय रूप से `summary` या `detail` CSV निर्यात करता है और पथ तथा `sha256` लौटाता है |

## कॉन्फ़िगरेशन

किसी Cordis कॉन्फ़िगरेशन कुंजी की आवश्यकता नहीं है; सभी विकल्प प्रति टूल कॉल पास किए जाते हैं। पैरामीटर, हेडर उपनाम, नियम और `DSH_AR_AGING_HOME` के लिए [docs/configuration.md](docs/configuration.md) देखें।

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **पठन/लेखन सीमाएँ**: केवल उपयोगकर्ता द्वारा निर्दिष्ट CSV (≤ 20 MB) पढ़ता है और केवल `$DSH_HOME/dsh-ar-aging/exports/` में लिखता है। स्रोत CSV कभी नहीं बदले जाते।
- **ऑफ़लाइन निष्पादन**: कोई नेटवर्क अनुरोध, बाहरी सेवाएँ या मॉडल कॉल नहीं।
- **दायरा सीमाएँ**: प्रति फ़ाइल एकल मुद्रा (कोई FX रूपांतरण नहीं); नकारात्मक क्रेडिट मेमो, डूबत ऋण प्रावधान, राइट-ऑफ़ या सीधे PDF/Excel इनपुट को संभालता नहीं है।

## संगतता

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1` (शून्य रनटाइम निर्भरताएँ)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## विस्तार और उन्नत उपयोग

परीक्षण के दौरान `DSH_AR_AGING_HOME` के माध्यम से स्थानीय लेखन रूट को ओवरराइड करें, या बंडल किए गए 13-पंक्ति सिंथेटिक गोल्डन फ़िक्स्चर (`samples/quickstart/expected/result.json`) के विरुद्ध आउटपुट सत्यापित करने के लिए `pnpm run quickstart` चलाएँ।

## सामान्य प्रश्न

- **क्या एजिंग की गणना चालान तिथि से होती है या देय तिथि से?**
  एजिंग `invoice_date` (`as_of - invoice_date`) का उपयोग करता है, जबकि अतिदेय स्थिति `due_date` (`due_date < as_of`) का उपयोग करती है। 100 दिन पुराना चालान जो अभी देय नहीं है, `0` अतिदेय राशि के साथ `91-180` में दिखाई देता है।
- **एकाधिक मुद्राओं को कैसे संभाला जाता है?**
  एक CSV फ़ाइल में एक ही 3-अक्षर मुद्रा कोड होना चाहिए; मिश्रित मुद्राएँ `E_AR_CSV_ROW` उत्पन्न करती हैं। फ़ाइलों को मुद्रा के अनुसार विभाजित करें या पहले अपने ERP में परिवर्तित करें।
- **क्या राशियाँ पूर्ण मुद्रा इकाइयों में हैं या सेंट में?**
  टूल इनपुट और JSON आउटपुट पूर्णांक सेंट (`128000000` = 1,280,000.00) का उपयोग करते हैं, जबकि निर्यात किए गए CSV मानों को दो दशमलव स्थानों तक फ़ॉर्मेट करते हैं।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

PerryLink वित्त प्लगइन परिवार में `dsh-ar-collection`, `dsh-ap-three-way` और `dsh-bankrec` के साथ सीधे जुड़ता है। सभी 99 प्लगइन की सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

- स्थानीय सत्यापन: `pnpm run check` (`lint`, `typecheck`, `test` और `gate` चलाता है)
- लाइसेंस: Apache-2.0 ([LICENSE](LICENSE) देखें)

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-ar-aging)
<!-- /automd:footer -->
