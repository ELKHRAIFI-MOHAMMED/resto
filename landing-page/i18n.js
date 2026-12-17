// Static, trusted editorial translations. French originals stay in the HTML,
// so the page remains readable without JavaScript or localStorage access.
(() => {
  const translations = [
    ['.skip-link', 'دوز للمحتوى'],
    ['.menu-toggle', 'القائمة <span aria-hidden="true">☰</span>'],
    ['#navigation > a', ['كيفاش كيخدم', 'شنو فيه', 'المشروع ديالك', 'طلب عرض توضيحي']],
    ['.intro-tag', '<span aria-hidden="true">✳</span> للمطاعم اللي باغين يخدمو بطريقتهم.'],
    ['h1', 'الريسطو ديالك.<br>الكوموندات ديالك.<br>الموقع ديالك.'],
    ['.hero-description', 'الماكلة ديالك كتشهي. الموقع كيوجد الكوموندة. وواتساب كيربطك بالزبناء ديالك.'],
    ['.hero-detail', 'RestoFlow كيجمع المينيو، الكوموندات والتوصيل فبلاصة وحدة، بالهوية ديال المطعم ديالك.'],
    ['.actions > a', ['طلب عرض توضيحي', '<span class="play" aria-hidden="true">▷</span> شوف كيفاش كيخدم']],
    ['.hero-note', 'الزبون ما محتاجش يدير حساب. خدام فالتلفون، الطابليط والكمبيوتر.'],
    ['.stage-heading > span:first-child', 'مينيو على ذوقك.'],
    ['.whatsapp-note strong', 'الكوموندة واجدة.'],
    ['.whatsapp-note div > span', 'الزبون كيصيفطها ليك فواتساب.'],
    ['.demo-label', 'صور حقيقية من الموقع · مطعم تجريبي'],
    ['.capabilities .container > span', ['بالهوية ديالك', 'الفرنسية · العربية · الإنجليزية', 'توصيل ولا تاخد الطلب من المطعم', 'المينيو بكود QR']],
    ['.problems .section-label', 'الخدمة اليومية، أسهل'],
    ['#problems-title', 'نقص من الأخذ والرد.<br>وركز على الخدمة.'],
    ['.problem-list h3', ['« شنو عندكم فالمينيو؟ »', '« شنو الصوص؟ وفين العنوان؟ »', '« فين وصلات هاد الكوموندة؟ »']],
    ['.problem-list p', ['بارطاجي لينك فالسوشيال ميديا ولا حط كود QR فوق الطابلة. الزبناء كيلقاو الماكلة، التصاور والأثمنة.', 'الاختيارات، الكميات وطريقة التوصيل كيتحددو قبل ما يتصيفط المساج فواتساب.', 'الفريق ديالك كيلقى الكوموندات المسجلة وكيبدل الحالة ديالها من فضاء التسيير.']],
    ['.journey .section-label', 'ساهل على الزبناء ديالك'],
    ['.journey h2', 'من « هادي كتشهي »<br>حتى « صيفطت الكوموندة ».'],
    ['.journey .section-heading > p', 'خطوات واضحة فالتلفون. الزبون كيختار على خاطرو، ونتا كتوصل بالتفاصيل.'],
    ['.steps h3', ['كيشوف المينيو ديالك', 'كيوجد الكوموندة', 'كيختار كيفاش يتوصل', 'كيصيفط فواتساب']],
    ['.steps p', ['من لينك ولا كود QR، باللغة اللي بغا.', 'الماكلة، الحجم، الإضافات والملاحظات للكوزينة.', 'توصيل ولا ياخد الطلب من المطعم، والمجموع والمصاريف باينين.', 'المساج واجد. هو كيضغط على إرسال، ونتا كتأكد الكوموندة.']],
    ['.journey-bottom > span', 'الخلاص ملي توصل الكوموندة ولا ملي ياخدها الزبون من المطعم.'],
    ['.journey-bottom > a', 'شوف شاشات الموقع'],
    ['.sample-header > span:nth-child(2)', 'المطعم ديالك'],
    ['.sample-lang', 'عربي'],
    ['.sample-content p', 'الماكلة ديالك تستاهل<br>واجهة خاصة بيها.'],
    ['.sample-button', 'شوف المينيو'],
    ['.swatches > span:last-child', 'الألوان ديالك، والأجواء ديالك.'],
    ['.art-caption', 'مثال توضيحي على التخصيص'],
    ['.identity .section-label', 'الاسم ديالك هو اللي كيبان'],
    ['.identity h2', 'ماشي غير مينيو.<br>عنوانك فالإنترنت.'],
    ['.identity h2 + p', 'السميّة، اللوغو، التصاور والألوان ديالك. موقع كيبين الهوية ديال المطعم، وكيبقى قريب من الزبناء فالتلفون ديالهم.'],
    ['.identity .check-list li', ['مينيو بالفرنسية، العربية والإنجليزية', 'بدل الأثمنة، التصاور والماكلة المتوفرة', 'كود QR تطبعو للطابلات ديالك', 'دخل المينيو من ملف Excel ولا CSV']],
    ['.management .section-label', 'بالنسبة للفريق ديالك'],
    ['.management h2', 'الخدمة دايرة.<br>بقا متبع كلشي.'],
    ['.management .section-heading > p', 'من نهار كتجي الكوموندة حتى كيخرج الليفرور، كل واحد كيلقى المعلومات اللي محتاج.'],
    ['.preview-bar > span:nth-child(2)', 'تعرف على RestoFlow'],
    ['.preview-demo', 'تجربة'],
    ['.preview-tabs button', ['الرئيسية', 'المينيو', 'مينيو QR']],
    ['.management-features h3', ['الكوموندات متبعين', 'التوصيل منظم', 'الخدمة باينة ليك']],
    ['.management-features p', ['أكد الكوموندات، بدل الحالة ديالها وطبع بون للكوزينة.', 'حدد مناطق ومصاريف التوصيل. وزع الكوموندات على الليفرورات، وكل واحد عندو الفضاء ديالو فالتلفون.', 'شوف الكوموندات، المداخيل ديال الطلبات المؤكدة والماكلة الأكثر طلباً فالفترة اللي تختار.']],
    ['.offers .section-label', 'الأفكار ديالك فالمينيو'],
    ['.offers h2', 'فورمولة الغدا.<br>كود تخفيض للويكاند.<br>الاختيار ليك.'],
    ['.offers h2 + p', 'وجد فورمولات الزبون يختار شنو يدخل فيها، وكودات تخفيض بالتواريخ والشروط وعدد الاستعمالات اللي تحدد.'],
    ['.ticket-top > span:first-child', 'العرض الجاي ديالك'],
    ['.offer-ticket h3', 'فورمولة وحدة.<br>واختيارات أكثر.'],
    ['.offer-ticket > p', 'طبق + حاجة معاه + مشروب، من بين المنتجات اللي نتا كتختار.'],
    ['.ticket-bottom > span', 'المنتجات ديالك.<br>الشروط ديالك.'],
    ['.ticket-bottom strong', 'العرض ديالك.'],
    ['.offer-ticket small', 'مثال ديال فورمولة تقدر توجدها'],
    ['.setup .section-label', 'مشروع على قياسك'],
    ['.setup h2', 'كنبداو بالمينيو ديالك.<br>وكنوجدو الموقع ديالك.'],
    ['.setup-steps strong', ['نهضرو على المطعم ديالك', 'نوجدو الواجهة ديالك', 'نجربو قبل الانطلاقة']],
    ['.setup-steps p', ['المينيو، الهوية ديالك وكيفاش كتنظم التوصيل ولا سحب الطلب من المطعم.', 'نختارو الألوان، ندخلو المينيو ونضبطو مناطق التوصيل.', 'نجربو مسار الكوموندة مع بعضياتنا، ونوريوك كيفاش تستعمل فضاء التسيير.']],
    ['.pricing-label', 'الموقع ديالك مع RestoFlow'],
    ['.pricing h3', 'عرض مناسب<br>للمطعم ديالك.'],
    ['.price', 'الثمن حسب المشروع'],
    ['.pricing > p:not(.price)', 'شنو داخل فالعرض، المدة، الاستضافة والمواكبة: كلشي كيتوضح فالاقتراح ديالك.'],
    ['.pricing .check-list li', ['موقع بالهوية ديالك', 'مينيو وكوموندات عبر واتساب', 'فضاء لتسيير المطعم', 'إعداد التوصيل وسحب الطلبات']],
    ['.pricing > a', 'نهضرو على مشروعي'],
    ['.faq .section-label', 'قبل ما تبدا'],
    ['.faq h2', 'يمكن هاد الأسئلة<br>كتدور فبالك.'],
    ['.faq summary', ['واش الزبناء خاصهم ينزلو تطبيق؟', 'واش الكوموندات كيتأكدو بوحدهم؟', 'واش نقدر نبدل المينيو بوحدي؟', 'كيفاش كيخلصو الزبناء؟', 'واش نقدر نخدم بالليفرورات ديالي؟', 'شحال الثمن ووقتاش نقدر نبدا؟']],
    ['.faq details p', ['لا. كيفتحو الموقع فالمتصفح ديال التلفون ولا الكمبيوتر، بلا ما يديرو حساب. وكيستعملو واتساب باش يصيفطو تفاصيل الكوموندة.', 'لا. الكوموندة كتتسجل اللول، ومن بعد كيتحل واتساب بمساج واجد. الزبون خاصو يضغط على إرسال، والفريق ديالك كيأكد الطلب من بعد.', 'إيه. من فضاء التسيير تقدر تبدل المنتجات، الأثمنة، التصاور، الإضافات والماكلة المتوفرة. وتقدر حتى تدخل المينيو من Excel ولا CSV.', 'الخلاص كيكون عند التوصيل ولا ملي ياخد الزبون الطلب من المطعم. النسخة الحالية ديال RestoFlow ما فيهاش الخلاص أونلاين.', 'إيه. كل ليفرور عندو حساب وفضاء فالتلفون كيشوف فيه الكوموندات اللي تعطات ليه وكيبدل الحالة ديال التوصيل.', 'الثمن والمدة كيتحددو حسب المشروع ديالك. فالعرض التوضيحي كنفهمو شنو محتاج، ومن بعد كنوجدو ليك اقتراح فيه التجهيز والخدمات اللي داخلين.']],
    ['.contact-section .section-label', 'وعلاش ما يكونش المطعم ديالك؟'],
    ['.contact-section h2', 'الكوموندة الجاية<br>ديالك كتبدا<br>من هنا.'],
    ['.contact-section h2 + p', 'عرفنا بالمطعم ديالك. نشوفو مع بعضياتنا كيفاش RestoFlow يقدر يعاونك فالخدمة اليومية.'],
    ['.contact-signoff', 'الماكلة ديالك. الهوية ديالك. RestoFlow.'],
    ['#demo-form h3', 'نوجدو العرض التوضيحي ديالك'],
    ['label[for="restaurant"]', 'سمية المطعم'],
    ['label[for="city"]', 'المدينة'],
    ['label[for="need"]', 'شنو محتاج بالأساس؟'],
    ['#need option', ['نبين المينيو ديالي ونتوصل بالكوموندات', 'ننظم الكوموندات والتوصيل ديالي', 'نتعرف على جميع الإمكانيات']],
    ['#contact-submit', 'نوجد طلب العرض التوضيحي'],
    ['label[for="prepared-message"]', 'المساج ديالك'],
    ['#copy-message', 'نسخ المساج'],
    ['#send-message', 'حل واتساب'],
    ['.footer > div > p', 'الكوموندات أونلاين، بطريقتك.'],
    ['.footer > p', 'الصور من RestoFlow، مطعم تجريبي.<br>المعلومات والنتائج غير أمثلة للتوضيح.'],
    ['.footer > a', 'نهضرو على المطعم ديالك'],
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
    note: ['Un message prêt à copier. Aucune donnée n’est envoyée depuis cette page.', 'مساج واجد للنسخ. حتى معلومة ما كتتصيفط من هاد الصفحة.'],
    contactNote: ['Vérifiez votre message, puis ouvrez WhatsApp pour l’envoyer. Aucune donnée n’est enregistrée sur cette page.', 'راجع المساج، ومن بعد حل واتساب باش تصيفطو. حتى معلومة ما كتتسجل فهاد الصفحة.'],
    required: ['Merci de renseigner ce champ.', 'عمر هاد الخانة عافاك.'],
    ready: ['Votre message est prêt. Il sera envoyé uniquement lorsque vous le confirmerez dans WhatsApp.', 'المساج واجد. ما غادي يتصيفط حتى تأكدو نتا فواتساب.'],
    noContact: ['Message préparé, non envoyé. Le contact commercial sera bientôt disponible ; vous pouvez copier votre demande.', 'المساج واجد ولكن ما تصيفطش. رقم التواصل غادي يكون متوفر قريب؛ دابا تقدر تنسخ الطلب ديالك.'],
    copied: ['Message copié. Vous pouvez le coller dans votre conversation.', 'تنسخ المساج. تقدر تلصقو فالمحادثة ديالك.'],
    copyFallback: ['Sélectionnez Copier dans le menu de votre appareil, ou utilisez Ctrl+C / Cmd+C.', 'اختار نسخ من القائمة ديال الجهاز، ولا استعمل Ctrl+C / Cmd+C.'],
    homeAlt: ['Accueil actuel du restaurant de démonstration RestoFlow', 'الصفحة الرئيسية الحالية ديال المطعم التجريبي RestoFlow'],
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
    document.title = language === 'ary' ? 'RestoFlow — الريسطو ديالك. الكوموندات ديالك. الموقع ديالك.' : 'RestoFlow — Votre restaurant, vos commandes, votre site.';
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
