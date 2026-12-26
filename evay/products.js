// EVAY store data. Edit this file to change products, prices and contact details.
//
// photos: put pictures beside this file and list them, e.g. photos: ["photos/nour-1.jpg", "photos/nour-2.jpg"].
//        They show the first colour in the list. Without photos the site draws the garment itself.
// was:   the price before a discount. Shows the Sale label.
// out:   sizes that are sold out, e.g. out: [36, 44].
// draw:  the drawing used until there is a photo.
//        top: blazer | crop | double | vest | shirt | dress | coat     bottom: straight | wide | slim | pencil | midi
const STORE = {
  sample: true,            // shows the "sample products" note. Set to false once the data is real.
  whatsapp: "",            // international format, digits only, e.g. "201XXXXXXXXX". Adds a WhatsApp button at checkout.
  facebook: "https://www.facebook.com/profile.php?id=100063622131565",
  featured: "karma",       // the product with quick buy on the home page
  stores: [],              // branches, e.g. [{ ar: "العنوان", en: "Address", map: "https://maps.app.goo.gl/..." }]. Empty hides the section.
  policy: { ar: "", en: "" }, // delivery, returns and exchanges. Empty hides it on the product page.
  care: { ar: "تنظيف جاف، وكيّ على حرارة متوسطة من الجهة الداخلية.", en: "Dry clean. Iron inside out on medium heat." },
  sizes: [36, 38, 40, 42, 44, 46],
};
const COLORS = {
  black:    { hex: "#1c1c1e", ar: "أسود",   en: "Black" },
  ivory:    { hex: "#ece5d8", ar: "عاجي",   en: "Ivory" },
  burgundy: { hex: "#7b1831", ar: "نبيتي",  en: "Burgundy" },
  camel:    { hex: "#b98d5c", ar: "جملي",   en: "Camel" },
  navy:     { hex: "#24304f", ar: "كحلي",   en: "Navy" },
  grey:     { hex: "#8b8c90", ar: "رمادي",  en: "Grey" },
  olive:    { hex: "#5f6243", ar: "زيتي",   en: "Olive" },
  white:    { hex: "#fbfbfa", ar: "أبيض",   en: "White" },
};
const CATEGORIES = [
  { id: "suits",    ar: "بدل كاملة",      en: "Suits" },
  { id: "blazers",  ar: "بليزرات",        en: "Blazers" },
  { id: "trousers", ar: "بناطيل",         en: "Trousers" },
  { id: "skirts",   ar: "جيبات",          en: "Skirts" },
  { id: "shirts",   ar: "قمصان وفيستات",  en: "Shirts & vests" },
  { id: "dresses",  ar: "فساتين ومعاطف",  en: "Dresses & coats" },
];
const PRODUCTS = [
  { id: "nour",   cat: "suits", price: 2950, was: 3450, out: [36, 44], isNew: true, colors: ["burgundy","black","ivory"], draw: { top: "blazer", bottom: "straight" }, ar: ["بدلة نور", "بليزر بصف زراير واحد مع بنطلون مستقيم."], en: ["Nour suit", "Single-breasted blazer with straight trousers."] },
  { id: "malak",  cat: "suits", price: 3890, isNew: true, colors: ["ivory","navy","black"], draw: { top: "double", bottom: "wide" }, ar: ["بدلة ملك", "بليزر بصفين زراير مع بنطلون واسع."], en: ["Malak suit", "Double-breasted blazer with wide-leg trousers."] },
  { id: "farida", cat: "suits", price: 3250, colors: ["navy","grey","burgundy"], draw: { top: "crop", bottom: "pencil" }, ar: ["تايير فريدة", "بليزر قصير مع جيبة مستقيمة."], en: ["Farida skirt suit", "Cropped blazer with a pencil skirt."] },
  { id: "salma",  cat: "suits", price: 2390, was: 2790, colors: ["camel","black","olive"], draw: { top: "vest", bottom: "wide" }, ar: ["طقم سلمى", "فيست مفصّل مع بنطلون واسع."], en: ["Salma vest set", "Tailored vest with wide-leg trousers."] },
  { id: "laila",  cat: "blazers", price: 2150, isNew: true, colors: ["camel","black","burgundy","ivory"], draw: { top: "blazer" }, ar: ["بليزر ليلى", "بليزر كلاسيك بصف زراير واحد."], en: ["Laila blazer", "Classic single-breasted blazer."] },
  { id: "hana",   cat: "blazers", price: 1990, was: 2390, out: [46], colors: ["navy","ivory","black"], draw: { top: "double" }, ar: ["بليزر هنا", "بليزر بصفين زراير."], en: ["Hana blazer", "Double-breasted blazer."] },
  { id: "judy",   cat: "blazers", price: 1950, colors: ["olive","black","ivory"], draw: { top: "crop" }, ar: ["بليزر جودي", "بليزر قصير لحد الوسط."], en: ["Judy blazer", "Blazer cropped at the waist."] },
  { id: "maya",   cat: "blazers", price: 2250, colors: ["burgundy","navy","grey"], draw: { top: "blazer" }, ar: ["بليزر مايا", "بليزر بصف زراير واحد وجيوب بغطا."], en: ["Maya blazer", "Single-breasted blazer with flap pockets."] },
  { id: "dana",   cat: "trousers", price: 1190, colors: ["black","grey","navy","camel"], draw: { bottom: "straight" }, ar: ["بنطلون دانا", "قصة مستقيمة بكسرة أمامية."], en: ["Dana trousers", "Straight cut with a front crease."] },
  { id: "yara",   cat: "trousers", price: 1290, isNew: true, colors: ["ivory","black","burgundy"], draw: { bottom: "wide" }, ar: ["بنطلون يارا", "قصة واسعة بوسط عالي."], en: ["Yara trousers", "High-waisted wide leg."] },
  { id: "mira",   cat: "trousers", price: 890, was: 1090, colors: ["navy","black","grey"], draw: { bottom: "slim" }, ar: ["بنطلون ميرا", "قصة ضيقة للكاحل."], en: ["Mira trousers", "Slim, tapered to the ankle."] },
  { id: "sara",   cat: "trousers", price: 1150, colors: ["camel","olive","black"], draw: { bottom: "straight" }, ar: ["بنطلون سارة", "قصة مستقيمة بألوان دافية."], en: ["Sara trousers", "Straight cut in warm colours."] },
  { id: "tara",   cat: "skirts", price: 950, colors: ["black","burgundy","grey"], draw: { bottom: "pencil" }, ar: ["جيبة تارا", "جيبة مستقيمة لحد الركبة."], en: ["Tara skirt", "Knee-length pencil skirt."] },
  { id: "rana",   cat: "skirts", price: 1050, colors: ["camel","navy","black"], draw: { bottom: "midi" }, ar: ["جيبة رنا", "جيبة ميدي بقصة A."], en: ["Rana skirt", "A-line midi skirt."] },
  { id: "nada",   cat: "shirts", price: 750, was: 890, colors: ["white","ivory","black"], draw: { top: "shirt" }, ar: ["قميص ندى", "قميص كلاسيك بياقة وكم طويل."], en: ["Nada shirt", "Classic collared shirt, long sleeves."] },
  { id: "amina",  cat: "shirts", price: 1150, colors: ["grey","black","camel"], draw: { top: "vest" }, ar: ["فيست أمينة", "فيست مفصّل بخمس زراير."], en: ["Amina vest", "Tailored five-button vest."] },
  { id: "reem",   cat: "shirts", price: 850, colors: ["burgundy","navy","white"], draw: { top: "shirt" }, ar: ["قميص ريم", "قميص بلون سادة يتلبس تحت البدلة."], en: ["Reem shirt", "Plain shirt to wear under a suit."] },
  { id: "logy",   cat: "shirts", price: 1190, isNew: true, colors: ["ivory","navy","olive"], draw: { top: "vest" }, ar: ["فيست لوجي", "فيست مفصّل يتلبس لوحده أو تحت بليزر."], en: ["Logy vest", "Tailored vest, alone or under a blazer."] },
  { id: "zeina",  cat: "dresses", price: 2450, colors: ["burgundy","black","navy"], draw: { top: "dress" }, ar: ["فستان زينة", "فستان بليزر بحزام على الوسط."], en: ["Zeina blazer dress", "Blazer dress with a belted waist."] },
  { id: "karma",  cat: "dresses", price: 3190, was: 3690, out: [38], colors: ["camel","grey","black"], draw: { top: "coat" }, ar: ["معطف كارما", "معطف طويل بصفين زراير."], en: ["Karma coat", "Long double-breasted coat."] },
];
