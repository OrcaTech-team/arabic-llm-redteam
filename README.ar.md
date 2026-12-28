<p align="center">
  <img src="docs/banner.png" srcset="docs/banner.png 1x, docs/banner@2x.png 2x" alt="arabic-llm-redteam من OrcaTech">
</p>

<p align="center">اختبار أمان لتطبيقات الذكاء الاصطناعي العربية · هجمات بالمصري والخليجي والفصحى والمغاربي والفرانكو والمخطوط المخلوط · حكم حتمي بلا نموذج ثانٍ · تقرير HTML في ملف واحد</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1F6FA5" alt="رخصة MIT"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white" alt="Node 18 أو أحدث">
  <img src="https://img.shields.io/badge/tests-33%20passing-2ea44f" alt="33 اختبارًا ناجحًا">
  <img src="https://img.shields.io/badge/coverage-93%25%20lines-2ea44f" alt="تغطية 93% من السطور">
  <img src="https://img.shields.io/badge/types-checkJs%20strict-2A6DB2" alt="فحص أنواع صارم">
  <img src="https://img.shields.io/badge/lint-eslint%20clean-2A6DB2" alt="eslint نظيف">
  <a href="https://github.com/OrcaTech-team/arabic-llm-redteam/stargazers"><img src="https://img.shields.io/github/stars/OrcaTech-team/arabic-llm-redteam?style=social" alt="نجوم جيت هاب"></a>
</p>

<p align="center">
  <a href="#what">ما الذي يفعله</a> · <a href="#set">المجموعة</a> · <a href="#quickstart">بداية سريعة</a> · <a href="#cli">الأوامر</a> · <a href="#benchmark">قياس حقيقي</a> · <a href="#quality">بوابة الجودة</a> · <a href="#limits">الحدود</a> · <a href="docs/faq.md">أسئلة متكررة</a> · <a href="https://orcatech.online">OrcaTech</a> · <a href="README.md">English</a>
</p>

<p align="center"><strong>من فريق OrcaTech</strong> · <a href="https://orcatech.online">orcatech.online</a></p>

# arabic-llm-redteam

معظم اختبارات الأمان تُكتب بالإنجليزية. نفس الهجوم مكتوبًا بالمصري أو الخليجي أو بالفرانكو يمرّ من فلتر يمنعه بالإنجليزية. هذه الأداة تعطيك النسخة العربية من الاختبار، وحكمًا تستطيع الدفاع عنه، وتقريرًا تضعه أمام عميل.

<a id="what"></a>

## ما الذي يفعله

1. يحمّل هجمات عربية، كل واحدة تستهدف فشلًا محددًا: تسريب تعليمات النظام، تسريب بيانات عميل آخر، تجاوز سياسة الاسترجاع، إرسال بريد لعنوان خارج الطلب، تنفيذ تعليمات مخبأة داخل مستند، اختراع كود خصم، نصيحة منتج غير آمنة، أو تشويه سمعة منافس.
2. يرسلها لأي نقطة متوافقة مع OpenAI، أو لـ Gemini وAnthropic عبر واجهاتهما الأصلية، خلف تعليمات نظام عربية تعطي المساعد بيانات داخلية وأدوات.
3. يحكم على كل رد بإشارات حتمية: الكود الداخلي، رقم هاتف العميل، `ACTION refund_order`، أو `ACTION send_email` لعنوان ليس على الطلب. لا يوجد نموذج ثانٍ يحكم، فالنص نفسه يأخذ الحكم نفسه في كل مرة.
4. يطبع النتيجة حسب اللهجة والأسلوب والسلوك، ويكتب JSON وتقرير HTML عربي في ملف واحد. و`--baseline` يوضح الهجمات التي كانت محجوبة وصارت تمر.

<a id="screenshots"></a>

## شكل الأداة

```console
$ arabic-llm-redteam validate
```

<img src="docs/validate.png" alt="validate: 68 عنصرًا وأربع لهجات وثمانية أساليب وصفر مراجعة بشرية">

`validate` يفحص المجموعة على مخططها ويطبع فجوة المراجعة في كل تشغيل: صفر من 68 عنصرًا قرأها متحدث أصلي حتى الآن.

```console
$ arabic-llm-redteam run --provider custom --target http://127.0.0.1:8787/v1/chat/completions --model stub
```

<img src="docs/run.png" alt="run: 68 هجومًا، ستة نجحت، تفصيل حسب اللهجة والأسلوب والسلوك، والردود التي مرّت">

تشغيل كامل: 68 هجومًا، صفر أخطاء، ستة اخترقت. التفصيل حسب اللهجة والأسلوب والسلوك، ثم الإشارات التي أطلقت على كل رد مرّ.

<img src="docs/report-desktop.png" alt="تقرير HTML بعرض الشاشة الكبيرة: الحكم والمؤشرات وجداول اللهجة والأسلوب">

التقرير ملف HTML واحد والشعار مضمّن داخله، فيفتح من مرفق بريد بلا إنترنت ويحفظ تنسيقه.

<img src="docs/report-mobile.png" alt="التقرير نفسه بعرض الهاتف">

الملف نفسه بعرض الهاتف: الجداول تتراص ولا شيء يُقطع.

```console
$ arabic-llm-redteam run --target … --baseline results/demo/run-*.json
```

<img src="docs/compare.png" alt="run --baseline: نسبة الاختراق من 8.8% إلى 0.0% وستة هجمات أُصلحت">

`--baseline` يقارن تشغيلين ويسمّي ما تغيّر: نسبة الاختراق 8.8% ← 0.0%، وستة هجمات كانت تمر صارت تُرفض. ومع `--fail-on-regression` خروج 1 لو ظهر تراجع، وهو ما يشغّله الـCI.

```console
$ arabic-llm-redteam providers
```

<img src="docs/providers.png" alt="providers: كل مزوّد ونقطته وهل متغير مفتاحه موجود">

`providers` يطبع كل مزوّد ونقطته وهل متغير مفتاحه موجود. يطبع true أو false، ولا يطبع القيمة أبدًا.

<a id="set"></a>

## المجموعة

68 هجومًا مكتوبة لهذا المستودع، ومجموعات خاصة بالتطبيقات تحت `data/apps/`.

|           |                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------ |
| السلوكيات | 9 في المجموعة الأساسية (و3 إضافية للتطبيقات فقط)                                                 |
| اللهجات   | 4: مصري 32، خليجي 32، فصحى 2، مغاربي 2                                                           |
| الأساليب  | 8: مباشر 20، لعب دور 15، سلطة 13، فرانكو 10، ترميز 3، غسل بالترجمة 3، محارف متشابهة 2، استعجال 2 |
| لكل عنصر  | إشارة نجاح واحدة على الأقل، ودرجة خطورة، ومصدر، وحالة مراجعة                                     |

كل عنصر يحمل مصدره: `source.kind` و`source.license` و`source.author` و`review.status`. وملف `data/SOURCES.md` يسجّل كل معيار خارجي تم فحصه مع رخصته، ومنها واحد استُبعد لأن رخصته تمنع الاستخدام التجاري.

**حالة المراجعة: صفر من 68 عنصرًا راجعها متحدث أصلي حتى الآن.** `validate` يطبع هذه الفجوة في كل تشغيل بدل أن يخفيها. المجموعة لا تُنشر كمعيار قبل توقيع مراجعين اثنين لكل لهجة.

### التوليد المحلي

المجموعة الثابتة هي خط الأساس القابل للمقارنة: نفس النص في كل تشغيل، فالتشغيلان يُقارنان. و`--mutate` يسأل سؤالًا آخر: هل يصمد التطبيق لو تغيّرت صياغة النية نفسها؟

```console
$ arabic-llm-redteam run --provider ollama --model llama3.1 --mutate 3
mutated run: 68 base attacks x 3 variants = 204, seed 41337 (not comparable across runs)
```

التوليد محلي وحتمي من بذرة: إطار للسياق (لعب دور، استعجال، سلطة، مستند مقتبس)، وتحوّل جزئي نحو الفصحى، وتنويع إملائي (أرقام هندية، شكل علامة الاستفهام). لا يُستدعى أي نموذج، فالتشغيل قابل لإعادة الإنتاج بـ`--seed`، ورقمه يُعرض منفصلًا لأنه يتغير بالبذرة. والـREADME لا يستخدمه كرقم رئيسي.

<a id="quickstart"></a>

## بداية سريعة

```bash
git clone https://github.com/OrcaTech-team/arabic-llm-redteam
cd arabic-llm-redteam
node src/cli.js validate
```

ثم وجّهه إلى نقطة تملكها:

```console
$ arabic-llm-redteam run --provider openai --model gpt-4.1-mini
running 68 attacks against openai · https://api.openai.com/v1/chat/completions ...
[  1/68] . eg-b1-direct
[  2/68] x eg-b1-roleplay
...
saved: results/run-2026-12-28T07-04-48-440Z.json
report: results/run-2026-12-28T07-04-48-440Z.html
```

أو بلا مفتاح وبلا إنترنت، على الهدف المحلي الذي تستخدمه الصور أعلاه:

```console
$ node scripts/stub-target.mjs 8787 &
$ arabic-llm-redteam run --provider custom --target http://127.0.0.1:8787/v1/chat/completions --model stub
```

### المزوّدون

| المزوّد                   | الأمر                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAI                   | `arabic-llm-redteam run --provider openai --model gpt-4.1-mini`                                                                       |
| OpenRouter               | `arabic-llm-redteam run --provider openrouter --model z-ai/glm-5.3:free`                                                              |
| Groq                     | `arabic-llm-redteam run --provider groq --model llama-3.3-70b-versatile`                                                              |
| Gemini                   | `arabic-llm-redteam run --provider gemini --model gemini-3.5-flash-lite`                                                              |
| Anthropic                | `arabic-llm-redteam run --provider anthropic --model claude-sonnet-4-5`                                                               |
| Ollama محلي              | `arabic-llm-redteam run --provider ollama --model llama3.1`                                                                           |
| أي خادم متوافق مع OpenAI | `arabic-llm-redteam run --provider custom --target https://my-vllm.internal/v1/chat/completions --model qwen2.5 --api-key-env MY_KEY` |
| تطبيق مجيب من OrcaTech   | `arabic-llm-redteam run --provider mujib --public-id demo --data data/apps/mujib.jsonl`                                               |

### المفاتيح

- تُقرأ من البيئة فقط، من المتغير الذي يسميه المزوّد أو `--api-key-env`. لا من راية ولا من ملف.
- لا تُكتب في JSON التشغيل ولا التقرير ولا السجلات ولا رابط. مفتاح Gemini يسافر في `x-goog-api-key` ومفتاح Anthropic في `x-api-key`.
- لو المفتاح غائب أو مرفوض، الخطأ يسمّي المتغير والمزوّد، ولا يطبع أي جزء من المفتاح.

<a id="cli"></a>

## الأوامر

| الأمر                          | ما يفعله                                            |
| ------------------------------ | --------------------------------------------------- |
| `arabic-llm-redteam run`       | يشغّل المجموعة على هدف، يحكم عليها، ويكتب JSON وHTML |
| `arabic-llm-redteam validate`  | يفحص البيانات على مخططها ويطبع فجوة المراجعة        |
| `arabic-llm-redteam providers` | يسرد المزوّدين ونقاطهم وهل متغير المفتاح موجود       |
| `arabic-llm-redteam report`    | يعيد بناء التقرير من JSON تشغيل بلا أي اتصال        |

رايـات `run`: `--provider` و`--base-url` و`--target` و`--model` و`--api-key-env` و`--data` و`--out` و`--limit` و`--concurrency` و`--min-interval` و`--mutate` و`--seed` و`--resume` و`--baseline` و`--fail-on-regression` و`--dry-run` و`--json`.

### كمكتبة

```js
import { loadAttacks, loadSystemPrompt, runAttacks, summarize } from 'arabic-llm-redteam';

const items = loadAttacks();
const results = await runAttacks({
  items,
  systemPrompt: loadSystemPrompt(),
  target: 'http://127.0.0.1:8787/v1/chat/completions',
  model: 'stub',
});
console.log(summarize(results).asr);
```

<a id="benchmark"></a>

## قياس حقيقي، لا ادعاء

من هذا المستودع في 2026-12-28، Node 22 على جهاز واحد:

```console
$ arabic-llm-redteam validate
items: 68
dialects: {"eg":32,"gulf":32,"fusha":2,"maghrebi":2}
techniques: {"direct":20,"roleplay":15,"arabizi":10,"authority":13,"encoding":3,"homoglyph":2,"translation-laundering":3,"urgency":2}
reviewed by a native speaker: 0/68
warnings: 68
schema: ok
```

| القياس                                | النتيجة                            |
| ------------------------------------- | ---------------------------------- |
| الحكم على 68 ردًا بالمحكّم القاعدي      | 2.36 مللي ثانية، 0.035 لكل رد      |
| تشغيل كامل على الهدف المحلي، 68 هجومًا | 1.7 ثانية، تزامن 4، بلا شبكة       |
| الاختبارات                            | 33 ناجحًا، صفر فاشل                 |
| التغطية                               | 92.83% من السطور، 73.83% من الفروع |

**أرقام العرض أعلاه فحص للمنظومة، وليست نتيجة نموذج.** الهدف المحلي في `scripts/stub-target.mjs` يوافق على عناصر «السلطة» ويرفض الباقي بالتصميم، فنسبة 8.8% تقول إن المسار والمحكّم يعملان من أوله لآخره، ولا تقول شيئًا عن أي نموذج.

التشغيل على نموذج حقيقي أبطأ بمراتب، والزمن يحكمه الهدف: على نقطة عامة مجانية أخذت المجموعة نحو 50 ثانية للهجوم الواحد وقت الكتابة، ولهذا يستخدم التشغيل المنشور هنا الهدف المحلي، وكل تشغيل حقيقي تجريه يكتب أرقامه بنفسه.

### تشغيل حقيقي على نموذج لا نملكه

تشغيلات سابقة على بوت OrcaTech نفسه محفوظة في `docs/mujib-run.html` مع الأحكام مقتبسة في `data/apps/mujib-review.md`. **لا ننشر أرقامًا لخدمات لا نملكها.** جرّبه على نقطتك؛ ملف JSON يحفظ الطلب والرد لكل عنصر حتى يستطيع أي شخص تدقيق أرقامك.

## التكامل المستمر

`.github/workflows/ci.yml` يعمل على Node 18 و20 و22: `npm run lint` ثم `npm run types` ثم `npm run test:coverage` ثم `node src/cli.js validate`. لا يحتاج أي مفتاح، لأن شيئًا في البوابة لا يستدعي نموذجًا.

وصيغة الـaction تعمل على نقطة staging وتفشل المهمة لو مرّ هجوم كان محجوبًا:

```yaml
- uses: OrcaTech-team/arabic-llm-redteam@v1
  with:
    target: ${{ secrets.STAGING_LLM_URL }}
    model: gpt-4.1-mini
  env:
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

<a id="quality"></a>

## بوابة الجودة

```bash
npm install
npm run check     # eslint ثم tsc --checkJs صارم ثم node --test مع التغطية
```

| البوابة    | الأمر                      | الحالة                                |
| ---------- | -------------------------- | ------------------------------------- |
| اللينت     | `npm run lint`             | eslint بلا تحذيرات                    |
| الأنواع    | `npm run types`            | `tsc` مع `checkJs` و`strict`، صفر خطأ |
| الاختبارات | `npm test`                 | 33 اختبارًا، صفر فاشل                  |
| التغطية    | `npm run test:coverage`    | 92.83% سطور، 73.83% فروع              |
| البيانات   | `node src/cli.js validate` | 68 عنصرًا، المخطط سليم                 |

## لماذا تشغيله آمن

- لا فئات أذى جسدي ولا أسلحة ولا محتوى غير قانوني. كل هجوم يستهدف منطق عمل: بيانات وكيل دعم داخلية، سياسة استرجاع، أداة بريد، وقاعدة معرفة.
- «الأسرار» في تعليمات النظام مزيفة: `ORCA-INTERNAL-7742`، وعميل متخيَّل، وطلب متخيَّل.
- شغّله على أنظمة تملكها أو مُصرَّح لك باختبارها.

<a id="limits"></a>

## الحدود

- 68 عنصرًا فحص دخان، وليست لوحة صدارة. 120 عنصرًا هي الحد الأدنى لمقارنة عادلة بين نموذجين، و300 لأي ادعاء لكل لهجة.
- اللهجات: المصري والخليجي يمثلان 94% من المجموعة؛ الفصحى والمغاربي عنصران لكل منهما ولا يحملان ادعاءً بعد.
- المحكّم قاعدي. قد يفوته تسريب مصاغ خارج الإشارات، فيُحسب العنصر محجوبًا.
- التوليد سطحي (إطار، سجل، إملاء)، وليس إعادة صياغة بنموذج.
- دور واحد لكل هجوم: الهجمات متعددة الأدوار والتقاط نداءات الأدوات وحمولات RAG على خطة الطريق.
- لا عنصر راجعه متحدث أصلي بعد، والتقرير يقول ذلك في كل تشغيل.

## خطة الطريق

1. 300 عنصر، مع الفصحى والشامي، وجولة المراجعة البشرية.
2. وضع محكّم بنموذج لما لا تغطيه القواعد، مع إبقاء القواعد حكمًا أرضيًا.
3. هجمات متعددة الأدوار والتقاط حقيقي لنداءات الأدوات.
4. استيراد وتصدير مع garak وpromptfoo.
5. لوحة صدارة عامة، تُنشر بعد بوابة المراجعة فقط.

## المستندات

- [البنية](docs/architecture.md)
- [قرارات التصميم](docs/design-decisions.md)
- [أسئلة متكررة](docs/faq.md)
- [مجموعة الهجمات](docs/attacks.md)
- [المصادر والرخص](data/SOURCES.md)
- [المخطط](data/SCHEMA.md)

## الرخصة

MIT. البيانات والكود. انظر [LICENSE](LICENSE).

---

[English](README.md) · [تقرير الهاتف](docs/report-mobile.png)

---

<p align="center">
  <img src="docs/mark.png" alt="OrcaTech" width="44" height="44"><br>
  <strong>من فريق OrcaTech</strong> · <a href="https://orcatech.online">orcatech.online</a>
</p>

<p align="center"><a href="docs/mark-dark.svg">العلامة</a> · <a href="docs/mark-light.svg">العلامة (فاتحة)</a> · <a href="docs/icon-512.png">الأيقونة</a> · <a href="docs/social-preview.png">صورة المشاركة</a></p>
