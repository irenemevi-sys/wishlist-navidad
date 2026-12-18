export type Product = {
  id: string;
  name: string;
  price: string;
  url: string;
};

export const products: Product[] = [
  {
    id: "la-belle-paradise",
    name: "La Belle Paradise Garden Limited Edition — Jean Paul Gaultier (100 ml)",
    price: "102,59 €",
    url: "https://www.douglas.es/es/p/5011240006",
  },
  {
    id: "worldwide-green-hoodie",
    name: "Worldwide Green Hoodie — Scuffers",
    price: "80,00 €",
    url: "https://scuffers.com/products/worldwide-green-hoodie?variant=53880702632264&genero=mujer",
  },
  {
    id: "nike-p6000-pink",
    name: "Nike P-6000 Pink",
    price: "119,99 €",
    url: "https://www.footlocker.es/product/model/nike-p-6000-mujer-zapatillas/207326.html",
  },
  {
    id: "ritual-ayurveda-mist",
    name: "The Ritual of Ayurveda Hair & Body Mist — Rituals (50 ml)",
    price: "22,90 €",
    url: "https://www.rituals.com/nl-nl/the-ritual-of-ayurveda-hair-body-mist-50ml-1121754.html",
  },
  {
    id: "ritual-sakura-spray",
    name: "The Ritual of Sakura Shimmering Body Spray — Rituals (150 ml)",
    price: "17,90 €",
    url: "https://www.rituals.com/nl-nl/the-ritual-of-sakura-shimmering-body-spray-150ml-1119447.html",
  },
  {
    id: "berny-watch-white",
    name: "Berny Watch White (Quartz Dress Gold 2946L)",
    price: "62,83 €",
    url: "https://www.bernywatch.com/es/products/berny-women-quartz-dress-gold-watch-2946l",
  },
  {
    id: "kerastase-genesis",
    name: "Kérastase Génesis Sérum",
    price: "39,69 €",
    url: "https://www.douglas.es/es/p/5000379064",
  },
  {
    id: "benefit-benetint",
    name: "Benefit Lip Tint (Benetint formato viaje)",
    price: "28,00 €",
    url: "https://www.sephora.es/p/benetint---colorete-liquido-para-mejillas-y-labios-formato-viaje-P10044925.html",
  },
  {
    id: "sticky-dates",
    name: "Sticky Dates Exfoliante corporal — Lush (tamaño grande)",
    price: "24,00 €",
    url: "https://www.lush.com/es/es/p/sticky-dates-body-scrub",
  },
  {
    id: "ocean-salt",
    name: "Ocean Salt Autoconservante — Exfoliante facial y corporal — Lush (120 g)",
    price: "15,50 €",
    url: "https://www.lush.com/es/es/p/ocean-salt-selfpreserving-face-and-body-scrub",
  },
  {
    id: "grease-lightning",
    name: "Grease Lightning — Tratamiento antigranos — Lush (45 g)",
    price: "11,95 €",
    url: "https://www.lush.com/es/es/p/grease-lightning",
  },
  {
    id: "suit-up-trouser",
    name: "Suit Up Trouser (Short) Black — Alo Yoga (Talla M, largo Short)",
    price: "138,00 €",
    url: "https://www.aloyoga.com/en-es/products/w54428r-suit-up-trouser-short-black",
  },
  {
    id: "distress-curved-hoodie",
    name: "Distress Curved Hoodie Black — Cold Culture (Talla XL)",
    price: "79,00 €",
    url: "https://coldcultureworldwide.com/products/distress-curved-hoodie-black",
  },
  {
    id: "pijama-nana",
    name: "Conjunto de Pijama Nana Negro — Hunkemöller (Talla L)",
    price: "39,99 €",
    url: "https://www.hunkemoller.es/conjunto-de-pijama-nana-negro-302674.html",
  },
  {
    id: "kimono-lana-morado",
    name: "Kimono Largo Lana Morado — Hunkemöller (Talla M/L)",
    price: "66,99 €",
    url: "https://www.hunkemoller.es/kimono-largo-lana-morado-307483.html",
  },
  {
    id: "lip-cheat-tan",
    name: "Lip Cheat Contour Duo — Perfilador de labios dúo — Charlotte Tilbury (Tono Tan)",
    price: "29,00 €",
    url: "https://www.sephora.es/p/lip-cheat-contour-duo---perfilador-de-labios-duo-P1000207885.html",
  },
  {
    id: "plumpgasm-mini-trio",
    name: "Big Lip Plumpgasm Mini Trio — Estuche de regalo trío para labios — Charlotte Tilbury",
    price: "32,80 € (antes 41,00 €)",
    url: "https://www.sephora.es/p/big-lip-plumpgasm-mini-trio---estuche-de-regalo-trio-para-labios-P1000216432.html",
  },
  {
    id: "erborian-cc-creme",
    name: "CC Crème — Tratamiento Corrector con color — Erborian (Tono Nude, 15 ml)",
    price: "25,00 €",
    url: "https://www.sephora.es/p/cc-creme---tratamiento-corrector-con-color-%E2%80%93-efecto-saludable-luminosidad-P1000208831.html",
  },
  {
    id: "softsculpt-light-medium",
    name: "SoftSculpt Transforming Skin Enhancer — Bronceador en bálsamo — Makeup By Mario (Tono Light Medium)",
    price: "38,00 €",
    url: "https://www.sephora.es/p/softsculpt-transforming-skin-enhancer---bronceador-en-b%C3%A1lsamo-P10044340.html",
  },
];

const ids = new Set(products.map((product) => product.id));
if (ids.size !== products.length || products.length !== 19) {
  throw new Error("The wishlist catalog must contain 19 unique gifts");
}
for (const product of products) {
  if (!product.url.startsWith("https://")) {
    throw new Error(`Invalid catalog url for ${product.id}`);
  }
}
