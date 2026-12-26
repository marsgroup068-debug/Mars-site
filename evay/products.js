// EVAY store data. Edit this file to change products, prices and contact details.
//
// name:   [Arabic, Latin letters]. The site builds the full name and description in every language
//         from the name, the section and the cut. To write your own, add for any language:
//         title: { ar: "...", en: "..." }, text: { ar: "...", en: "..." }
// price:  in Egyptian pounds. Other currencies are worked out from it.
// was:    the price before a discount. Shows the Sale label.
// out:    sizes that are sold out, e.g. out: [36, 44].
// photos: put pictures beside this file and list them, e.g. photos: ["photos/nour-1.jpg", "photos/nour-2.jpg"].
//         They show the first colour in the list. Without photos the site draws the garment itself.
// draw:   the cut.  top: blazer (single-breasted) | double | crop     bottom: straight | wide | slim
const STORE = {
  sample: true,            // shows the "sample products" note. Set to false once the data is real.
  whatsapp: "",            // international format, digits only, e.g. "201XXXXXXXXX". Adds a WhatsApp button at checkout.
  facebook: "https://www.facebook.com/profile.php?id=100063622131565",
  featured: "malak",       // the product with quick buy on the home page
  stores: [],              // branches, e.g. [{ ar: "العنوان", en: "Address", map: "https://maps.app.goo.gl/..." }]. Empty hides the section.
  policy: { ar: "", en: "" }, // delivery, returns and exchanges. Empty hides it. Languages you leave out show the English.
  sizes: [36, 38, 40, 42, 44, 46],
};
const COLORS = { black: "#1c1c1e", ivory: "#ece5d8", burgundy: "#7b1831", camel: "#b98d5c", navy: "#24304f", grey: "#8b8c90", olive: "#5f6243" };
const CATEGORIES = ["suits", "blazers", "trousers"];
const PRODUCTS = [
  { id: "nour",   cat: "suits", name: ["نور", "Nour"],     price: 2950, was: 3450, out: [36, 44], colors: ["burgundy", "black", "ivory"], draw: { top: "blazer", bottom: "straight" } },
  { id: "malak",  cat: "suits", name: ["ملك", "Malak"],    price: 3890, isNew: true, out: [38], colors: ["ivory", "navy", "black"], draw: { top: "double", bottom: "wide" } },
  { id: "farida", cat: "suits", name: ["فريدة", "Farida"], price: 3250, colors: ["navy", "grey", "burgundy"], draw: { top: "crop", bottom: "wide" } },
  { id: "salma",  cat: "suits", name: ["سلمى", "Salma"],   price: 2790, was: 3190, colors: ["camel", "black", "olive"], draw: { top: "blazer", bottom: "slim" } },
  { id: "karma",  cat: "suits", name: ["كارما", "Karma"],  price: 3590, isNew: true, colors: ["black", "burgundy", "grey"], draw: { top: "double", bottom: "straight" } },
  { id: "zeina",  cat: "suits", name: ["زينة", "Zeina"],   price: 3090, colors: ["olive", "ivory", "navy"], draw: { top: "crop", bottom: "slim" } },
  { id: "laila",  cat: "blazers", name: ["ليلى", "Laila"], price: 2150, isNew: true, colors: ["camel", "black", "burgundy", "ivory"], draw: { top: "blazer" } },
  { id: "hana",   cat: "blazers", name: ["هنا", "Hana"],   price: 1990, was: 2390, out: [46], colors: ["navy", "ivory", "black"], draw: { top: "double" } },
  { id: "judy",   cat: "blazers", name: ["جودي", "Judy"],  price: 1950, colors: ["olive", "black", "ivory"], draw: { top: "crop" } },
  { id: "maya",   cat: "blazers", name: ["مايا", "Maya"],  price: 2250, colors: ["burgundy", "navy", "grey"], draw: { top: "blazer" } },
  { id: "logy",   cat: "blazers", name: ["لوجي", "Logy"],  price: 2090, colors: ["ivory", "camel", "black"], draw: { top: "crop" } },
  { id: "dana",   cat: "trousers", name: ["دانا", "Dana"], price: 1190, colors: ["black", "grey", "navy", "camel"], draw: { bottom: "straight" } },
  { id: "yara",   cat: "trousers", name: ["يارا", "Yara"], price: 1290, isNew: true, colors: ["ivory", "black", "burgundy"], draw: { bottom: "wide" } },
  { id: "mira",   cat: "trousers", name: ["ميرا", "Mira"], price: 890, was: 1090, colors: ["navy", "black", "grey"], draw: { bottom: "slim" } },
  { id: "sara",   cat: "trousers", name: ["سارة", "Sara"], price: 1150, colors: ["camel", "olive", "black"], draw: { bottom: "straight" } },
];
