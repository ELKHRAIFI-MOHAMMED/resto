// Static, trusted editorial translations. French originals stay in the HTML,
// so the page remains readable without JavaScript or localStorage access.
(() => {
  const translations = [
    ['.skip-link', 'دوز للمحتوى'],
    ['.menu-toggle', 'القائمة <span aria-hidden="true">☰</span>'],
    ["#navigation > a", ["المينيو بالكود", "المينيو ديالك", "تبع الخدمة", "نشوف كيفاش خدام"]],
    [".intro-tag", "<span aria-hidden=\"true\">✳</span> للسناكات والفاست فود فالمغرب."],
    ["h1", "عطي للسناك ديالك<br>موقع يليق بيه."],
    [".hero-description", "اللوغو ديالك، تصاور الماكلة ديالك، ومينيو واضح بالأثمنة. الزبون يسكانّي الكود فالطابلة ولا يدخل من لينك فالإنستغرام، ويلقى شنو يختار."],
    [".hero-detail", "بدّل الثمن، وجد عرض، وتبع الكوموندات والليفريزون من نفس البلاصة."],
    [".actions > a", ["بغيت نشوف كيفاش خدام", "<span class=\"play\" aria-hidden=\"true\">▷</span> شوف المينيو بالكود"]],
    [".hero-note", "الزبون ما محتاج لا يحمّل تطبيق لا يدير حساب باش يشوف المينيو."],
    [".stage-heading > span:first-child", "المينيو ديالك، مرتب وواضح."],
    [".whatsapp-note strong", "المينيو ديالك، ديما قريب."],
    [".whatsapp-note div > span", "فالطابلة ولا فالبيو ديال إنستغرام."],
    ['.demo-label', 'صور حقيقية من الموقع · مطعم تجريبي'],
    [".capabilities .container > span", ["السناك ديالك أونلاين", "مينيو بالكود", "بدّل الأثمنة والعروض", "تبع الكوموندات والليفريزون"]],

    [".journey .section-label", "وباش يدوز الكوموندة؟"],
    [".journey h2", "التفاصيل واجدين.<br>باقي غير تأكد الطلب."],
    [".journey .section-heading > p", "الزبون يختار الماكلة والحجم والإضافات. ما يبقاش يعاود يكتب ليك كلشي فمساج: تفاصيل الكوموندة كتوجد ليه فواتساب."],
    [".steps h3", ["كيحل المينيو", "كيختار شنو ياكل", "كيختار كيفاش ياخدها", "كيصيفط ليك فواتساب"]],
    [".steps p", ["من لينك ولا كود QR، باللغة اللي بغا.", "الطبق، الحجم، الإضافات وحتى الملاحظات بحال « بلا بصلة ».", "توصيل ولا يجي ياخدها من عندك. الثمن كامل ومصاريف التوصيل باينين.", "المساج كيتوجد ليه. هو كيصيفطو، ونتا كتأكد الكوموندة من بعد."]],
    [".journey-bottom > span", "الخلاص عند التوصيل ولا ملي يجي ياخد الكوموندة."],
    [".journey-bottom > a", "شوف صور الموقع"],
    ['.sample-header > span:nth-child(2)', 'المطعم ديالك'],
    ['.sample-lang', 'عربي'],
    [".sample-content p", "مرحبا بيك عندنا.<br>ها شنو كاين فالمينيو."],
    [".sample-button", "شوف شنو عندنا"],
    [".swatches > span:last-child", "الألوان اللي كيعرفوك بيها."],
    [".art-caption", "مثال باش تشوف كيفاش يقدر يبان موقعك"],
    [".identity .section-label", "السميّة ديالك والستايل ديالك"],
    [".identity h2", "موقع يبان فيه<br>السناك ديالك."],
    [".identity h2 + p", "ملي الزبون يدخل للموقع، يلقى اللوغو ديالك، الألوان ديالك وتصاور الماكلة اللي كتوجد. المينيو يبان مرتب، وكل منتوج باين بالتصويرة والثمن والاختيارات ديالو."],
    [".identity .check-list li", ["تصويرة ووصف لكل منتوج", "الحجم، الإضافات والثمن باينين", "المينيو بالفرنسية والعربية والإنجليزية", "لينك تحطو فواتساب وفالبيو ديال إنستغرام"]],
    [".management .section-label", "الكوموندات، الأرقام والليفريزون"],
    [".management h2", "شنو كيتطلب كثر؟<br>وفين وصلات الكوموندات؟"],
    [".management .section-heading > p", "شوف شحال من كوموندة تسجلات، شنو كيتطلب كثر، وشحال دخلات الطلبات المؤكدة فالفترة اللي تختار. وفالليفريزون، كتعرف كل كوموندة عند شكون."],
    ['.preview-bar > span:nth-child(2)', 'تعرف على RestoFlow'],
    ['.preview-demo', 'تجربة'],
    ['.preview-tabs button', ['الرئيسية', 'المينيو', 'مينيو QR']],
    [".management-features h3", ["عرف شنو خدام مزيان", "رتب الخدمة مع الليفرورات", "تبع التحضير فالكوزينة"]],
    [".management-features p", ["شوف المنتجات الأكثر طلباً وقارن الخدمة بين الفترات. هاد الأرقام كتخص غير الكوموندات اللي تسجلو فـ RestoFlow.", "حدد المناطق وثمن التوصيل ووزع الكوموندات. كل ليفرور كيلقى اللي عليه فالتلفون ديالو وكيبدل الحالة ديال التوصيل.", "أكد الكوموندة، بدل الحالة ديالها وطبع البون للكوزينة. التفاصيل كيبقاو مجموعين فبلاصة وحدة."]],
    [".offers .section-label", "العروض كتوجدهم نتا"],
    [".offers h2", "بغيتي دير باك للغدا؟<br>ولا عرض غير فالويكاند؟"],
    [".offers h2 + p", "ختار شنو يدخل فالباك، حط الثمن وحدد فوقاش يبدا ويسالي. وبغيتي تخفيض؟ وجد كود بالشروط اللي تناسبك. نتا اللي كتقرر شنو تعرض ووقتاش."],
    [".ticket-top > span:first-child", "مثلاً، باك ديال الغدا"],
    [".offer-ticket h3", "برݣر + فريت<br>+ مشروب."],
    [".offer-ticket > p", "الزبون يختار من المنتجات اللي دخلتي فالباك، والثمن ديال الباك باين من اللول."],
    [".ticket-bottom > span", "نتا كتختار المنتجات.<br>ونتا كتحدد الشروط."],
    [".ticket-bottom strong", "الباك ديالك."],
    [".offer-ticket small", "غير مثال، نتا كتوجد العرض اللي يناسبك"],
    [".setup .section-label", "باش نوجدو ليك الموقع"],
    [".setup h2", "نبدأو بالمينيو<br>والتصاور اللي عندك."],
    [".setup-steps strong", ["قول لينا كيفاش كتخدم", "نوجدو ليك الموقع", "نجربوه معاك قبل ما تبدا"]],
    [".setup-steps p", ["شنو فالمينيو؟ شنو الألوان ديالك؟ وكتوصل ولا الزبون كيجي ياخد الطلب؟", "ندخلو المينيو والتصاور، نركبو اللوغو والألوان، ونضبطو مناطق التوصيل.", "ندوزو معاك كوموندة للتجربة، ونوريوك فين تبدل المينيو وكيفاش تتبع الخدمة."]],
    ['.pricing-label', 'الموقع ديالك مع RestoFlow'],
    [".pricing h3", "نهضرو على شنو<br>محتاج للسناك ديالك."],
    ['.price', 'الثمن حسب المشروع'],
    [".pricing > p:not(.price)", "نوضحوا ليك شنو داخل فالثمن، شحال خاص من الوقت، والاستضافة والمواكبة كيفاش غادي يكونو."],
    [".pricing .check-list li", ["موقع باللوغو والألوان ديالك", "مينيو بالكود وكوموندات عبر واتساب", "بلاصة تسير منها الخدمة", "إعداد الليفريزون والطلبات اللي كيتاخدو من المحل"]],
    [".pricing > a", "نهضرو على السناك ديالي"],
    [".faq .section-label", "يمكن هادشي اللي بغيتي تسول"],
    [".faq h2", "نجاوبوك على هادو<br>قبل ما نبداو."],
    [".faq summary", ["واش الزبون خاصو يحمّل شي تطبيق؟", "واش الكوموندة كتتأكد بوحدها؟", "واش نقدر نبدل المينيو بوحدي؟", "كيفاش كيخلص الزبون؟", "واش نقدر نخدم بالليفرورات ديالي؟", "شحال غادي يجي الموقع ووقتاش يكون واجد؟", "إلا بدلت الثمن، واش نعاود نطبع الكود؟", "واش الأرقام فيها حتى المبيعات ديال المحل؟"]],
    [".faq details p", ["لا. كيسكانّي الكود ولا كيفتح اللينك، وكيلقى المينيو فالتلفون. لا تطبيق لا حساب باش يشوف الماكلة. إلا بغا يصيفط الكوموندة، كيستعمل واتساب.", "لا. كتتسجل اللول، ومن بعد كيتحل واتساب بتفاصيلها. الزبون خاصو يضغط على إرسال، ونتا ولا شي واحد من الفريق كيأكد الطلب.", "إيه. تقدر تبدل الأثمنة، التصاور، الإضافات والمنتجات المتوفرة من فضاء التسيير. وإذا عندك المينيو فـ Excel ولا CSV، تقدر تدخلو من الملف.", "كيخلص ملي توصلو الكوموندة ولا ملي يجي ياخدها من عندك. الخلاص أونلاين ما كاينش فالنسخة الحالية.", "إيه. كل ليفرور عندو حساب، كيشوف فالتلفون الكوموندات اللي تعطات ليه وكيبدل الحالة ديال التوصيل.", "على حساب شنو محتاج. نهضرو معاك، نوريوك كيفاش خدام، ومن بعد نعطيوك الثمن والمدة وشنو داخل فالعرض.", "لا، إلا بقا نفس اللينك ديال المينيو. كتبدل الثمن فالموقع، والزبون كيلقى الثمن الجديد ملي يعاود يحل المينيو من نفس الكود.", "هاد الأرقام غير ديال الكوموندات اللي تسجلو فـ RestoFlow. البيع اللي داز من برا ما كيتزادش بوحدو، والمداخيل اللي كتبان ماشي هي الربح الصافي."]],
    [".contact-section .section-label", "نهضرو على السناك ديالك"],
    [".contact-section h2", "ورّينا المينيو ديالك.<br>نوريّوك كيفاش يقدر يبان."],
    [".contact-section h2 + p", "بغيتي مينيو بالكود؟ موقع بالسميّة ديالك؟ ولا ترتب الليفريزون؟ قول لينا شنو محتاج ونوريوك شنو يقدر ينفعك."],
    [".contact-signoff", "تشوف كيفاش خدام، وتقرر واش مناسب ليك."],
    ["#demo-form h3", "مهتم؟ خلينا نهضرو."],
    ['label[for="restaurant"]', 'سمية المطعم'],
    ['label[for="city"]', 'المدينة'],
    ['label[for="need"]', 'شنو محتاج بالأساس؟'],
    ["#need option", ["موقع بالسميّة ديالي ومينيو بالكود", "نبدل الأثمنة ونوجد العروض", "نتبع الكوموندات والأرقام والليفريزون", "نتعرف على RestoFlow"]],
    ["#contact-submit", "نوجد المساج ديالي"],
    ['label[for="prepared-message"]', 'المساج ديالك'],
    ['#copy-message', 'نسخ المساج'],
    ['#send-message', 'حل واتساب'],
    [".footer > div > p", "موقع للسناك ديالك، ومينيو ساهل على الزبون."],
    ['.footer > p', 'الصور من RestoFlow، مطعم تجريبي.<br>المعلومات والنتائج غير أمثلة للتوضيح.'],
    ['.footer > a', 'نهضرو على المطعم ديالك'],
    [".qr-copy .section-label", "المينيو قدّام الزبون فالطابلة"],
    [".qr-copy h2", "يسكانّي الكود،<br>ويلقى المينيو قدّامو."],
    [".qr-description", "حط الكود فوق الطابلات ولا فالكونطوار. الزبون يوجه ليه كاميرا التلفون، يحل اللينك، ويشوف الماكلة بالتصاور والأثمنة. بلا ما يحمّل حتى تطبيق."],
    [".qr-steps li", ["كتطبع الكود ديال المينيو وتحطو فالطابلة.", "الزبون كيسكانّيه بكاميرا التلفون.", "كيحل اللينك وكيشوف المينيو بالأثمنة اللي حطيتي."]],
    [".qr-note", "بدلتي شي ثمن ولا شي منتوج؟ المينيو كيتبدل فالموقع. والكود كيبقى هو هو، ما دام اللينك ما تبدلش."],
    [".qr-copy > a", "شوف المينيو اللي كيتحل من الكود"],
    [".qr-preview-heading > span", "ها شنو كيلقى الزبون ملي كيسكانّي"],
    [".qr-preview figcaption", "صورة من المينيو ديال المطعم التجريبي، الواجهة هنا بالفرنسية."],
    [".price-copy .section-label", "المينيو يتبدل مع خدمتك"],
    [".price-copy h2", "بدّلتي الثمن؟<br>ما تحتاجش تعاود تطبع المينيو."],
    [".price-description", "غلا عليك الدجاج، الفرماج ولا الزيت؟ نتا كتقرر الثمن الجديد وكتبدلو من فضاء التسيير. ما تبقاش تعاود تطبع المينيو مع كل تبديل."],
    [".price-copy .check-list li", ["بدل ثمن شي منتوج ولا شي إضافة.", "بيّن للزبون ملي شي منتوج ما بقاش متوفر.", "بدل التصاور والوصف وقت ما احتاجيتي."]],
    [".price-note", "الأثمنة كتحددهم نتا. RestoFlow ما كيحسبش تكلفة الماكلة ولا الربح ديالك."],
    [".example-label", "جرب تبدل الثمن فهاد المثال"],
    [".editor-label", "عندك ففضاء التسيير"],
    [".price-dish", ["طاكوس دجاج", "طاكوس دجاج"]],
    [".customer-label", "فالمينيو اللي كيشوف الزبون"],
    [".example-note", "غير مثال للتجربة. حتى ثمن فالمطعم ديالك ما غادي يتبدل."],
  ];
  const attributes = [
    ['.brand[aria-label]', 'aria-label', 'RestoFlow، الرئيسية'],
    ['#navigation', 'aria-label', 'التنقل الرئيسي'],
    ['.identity-art', 'aria-label', 'تخصيص الموقع: اللوغو، الألوان واللغات'],
    ['.preview-tabs', 'aria-label', 'اختار صورة من الموقع'],
    ['#screen-link', 'aria-label', 'كبر الصورة فنافذة جديدة'],
    ['.phone-back img', 'alt', 'مينيو المطعم التجريبي بالتصنيفات والعروض ديالو'],
    ['.phone-front img', 'alt', 'صفحة طبق فـ RestoFlow بالصورة والاختيارات'],
    ['#restaurant', 'placeholder', 'سمية المطعم ديالك'],
    ['#city', 'placeholder', 'مثلاً: الدار البيضاء'],
  ];
  attributes.push(['.qr-preview img', 'alt', 'المينيو اللي كيتحل من الكود، فيه الماكلة والعروض ديال RestoFlow']);
  const bindings = translations.flatMap(([selector, values]) => {
    const nodes = [...document.querySelectorAll(selector)];
    const localized = Array.isArray(values) ? values : [values];
    if (nodes.length !== localized.length) throw new Error(`Translation mismatch: ${selector}`);
    return nodes.map((node, index) => ({ node, fr: node.innerHTML, ary: localized[index] }));
  });
  const attributeBindings = attributes.map(([selector, attribute, ary]) => {
    const node = document.querySelector(selector);
    return { node, attribute, fr: node.getAttribute(attribute), ary };
  });
  const messages = {
    priceTry: ['Essayer avec 49 DH', 'نجرب الثمن بـ 49 درهم'],
    priceReset: ['Revenir à 45 DH', 'نرجع لـ 45 درهم'],
    priceUpdated: ['Le prix a changé des deux côtés de cet exemple.', 'الثمن تبدل هنا وعند الزبون فهاد المثال.'],
    priceOriginal: ['Le prix de cet exemple est revenu à 45 DH.', 'رجعنا الثمن فهاد المثال لـ 45 درهم.'],
    note: ['Un message prêt à copier. Aucune donnée n’est envoyée depuis cette page.', 'مساج واجد للنسخ. حتى معلومة ما كتتصيفط من هاد الصفحة.'],
    contactNote: ['Vérifiez votre message, puis ouvrez WhatsApp pour l’envoyer. Aucune donnée n’est enregistrée sur cette page.', 'راجع المساج، ومن بعد حل واتساب باش تصيفطو. حتى معلومة ما كتتسجل فهاد الصفحة.'],
    required: ['Merci de renseigner ce champ.', 'عمر هاد الخانة عافاك.'],
    ready: ['Votre message est prêt. Il sera envoyé uniquement lorsque vous le confirmerez dans WhatsApp.', 'المساج واجد. حل واتساب وراجعو، ونتا اللي غادي تضغط على إرسال.'],
    noContact: ['Votre message est prêt à copier. Aucun contact n’est encore renseigné ici : votre demande n’a pas été envoyée.', 'المساج واجد تقدر تنسخو. رقم التواصل ما تزادش هنا باقي، والطلب ديالك ما تصيفطش.'],
    copied: ['Message copié. Vous pouvez le coller dans votre conversation.', 'تنسخ المساج. تقدر تلصقو فالمحادثة ديالك.'],
    copyFallback: ['Sélectionnez Copier dans le menu de votre appareil, ou utilisez Ctrl+C / Cmd+C.', 'اختار نسخ من القائمة ديال الجهاز، ولا استعمل Ctrl+C / Cmd+C.'],
    homeAlt: ['Accueil actuel du restaurant de démonstration RestoFlow', 'الصفحة الرئيسية ديال RestoFlow، مطعم للتجربة'],
    homeCaption: ['Accueil RestoFlow · Capture de la version actuelle. Restaurant, plats et prix fictifs.', 'الرئيسية ديال RestoFlow · صورة من النسخة الحالية بالفرنسية. المطعم، الماكلة والأثمنة للتجربة.'],
    menuAlt: ['Carte actuelle de RestoFlow avec catégories et plats', 'المينيو الحالي ديال RestoFlow بالتصنيفات والماكلة'],
    menuCaption: ['La carte RestoFlow · Capture actuelle, plats et prix de démonstration.', 'مينيو RestoFlow · صورة حالية بالفرنسية، الماكلة والأثمنة للتجربة.'],
    qrAlt: ['Menu RestoFlow accessible par QR code', 'مينيو RestoFlow اللي كيتحل بكود QR'],
    qrCaption: ['Menu QR code · Vue actuelle du menu seul, accessible depuis un QR code.', 'مينيو QR · الصورة الحالية بالفرنسية ديال المينيو بوحدو، كيتحل بكود QR.'],
  };
  let language = 'fr';
  const t = key => messages[key][language === 'ary' ? 1 : 0];
  function setLanguage(value) {
    language = value === 'ary' ? 'ary' : 'fr';
    const selectedNeed = document.querySelector('#need').selectedIndex;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ary' ? 'rtl' : 'ltr';
    bindings.forEach(binding => { binding.node.innerHTML = binding[language]; });
    attributeBindings.forEach(binding => binding.node.setAttribute(binding.attribute, binding[language]));
    document.querySelector('#need').selectedIndex = selectedNeed;
    document.querySelectorAll('[data-language]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === language)));
    document.title = language === 'ary' ? 'RestoFlow — موقع للسناك ديالك ومينيو بالكود.' : 'RestoFlow — Votre marque, votre menu QR et vos commandes.';
    const description = language === 'ary' ? 'موقع بالهوية ديال المطعم ديالك: مينيو، كوموندات واتساب، كود QR وتنظيم التوصيل. تعرف على RestoFlow.' : 'Votre site de commande à vos couleurs : menu multilingue, commandes WhatsApp, QR code et gestion des livraisons. Découvrez RestoFlow pour votre restaurant.';
    document.querySelector('meta[name="description"]').content = description;
    document.querySelector('meta[property="og:title"]').content = document.title;
    document.querySelector('meta[property="og:description"]').content = description;
    try { localStorage.setItem('restoflow.landing.language', language); } catch { /* Private browsing may disallow storage. */ }
    try { const url = new URL(location.href); url.searchParams.set('lang', language); history.replaceState(null, '', url); } catch { /* Direct file preview remains supported. */ }
    document.dispatchEvent(new Event('landing:languagechange'));
  }
  window.landingI18n = { t, get language() { return language; } };
  document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.language)));
  let saved;
  try { saved = localStorage.getItem('restoflow.landing.language'); } catch { /* French fallback. */ }
  setLanguage(new URLSearchParams(location.search).get('lang') ?? saved ?? 'fr');
})();
