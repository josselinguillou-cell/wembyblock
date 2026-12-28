// Rapprochement des noms entre les données historiques et l'API.
const ALIAS = {
  mowagner: "moritzwagner", moewagner: "moritzwagner", herbjones: "herbertjones", stephcurry: "stephencurry",
  ronholland: "ronaldholland", bennmathurin: "bennedictmathurin", alexandresarr: "alexsarr",
  jeenathanwilliams: "natewilliams", nicolasclaxton: "nicclaxton", carltoncarrington: "bubcarrington",
  gregoryjackson: "ggjackson", kenyonmartin: "kjmartin", sviatoslavmykhailiuk: "svimykhailiuk",
  hansenyang: "yanghansen", camjohnson: "cameronjohnson", cameronthomas: "camthomas",
  cameronwhitmore: "camwhitmore", cameronreddish: "camreddish", brandonboston: "bjboston", egordmin: "egordemin",
};

/** « Jusuf Nurkić » → « jusufnurkic », sans Jr., III, accents ni ponctuation. */
export function key(name) {
  const k = name
    .trim()
    .replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return ALIAS[k] ?? k;
}

export const slug = (name) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
