/* La voix de Signature ˢᶜ, telle que le générateur la donne à Claude : les mots, les faits et les règles qui valent
 * pour TOUT texte de vente, que « Créer un listing », la brochure d'un bien d'une autre agence et « Préparer la
 * fiche avec Claude » (site-fiche.js) ajoutent à leur consigne. Chaque consigne garde sa forme à elle.
 *
 * C'est la copie de ce qui concerne la vente dans le Skill « voix-de-signature »
 * (D:\IA\signature\site-web\.claude\skills\voix-de-signature\SKILL.md), version 7 du 01/12/2026 (la fiche du site
 * porte un court récit ET des points ; écrire d'après des photos, sans rien inventer) : un changement de la voix se
 * reporte ici, avec son numéro de version.
 *
 * Sa remarque du 30/11/2026 : un listing (surtout les biens des collaborateurs) garde sa description en
 * paragraphes, le bien, l'expérience et l'investissement ; ce qui le gâchait, ce sont les mots génériques qui
 * reviennent d'un listing à l'autre (« sanctuary », « fairway »...). La liste ci-dessous vient du Skill et des
 * mots les plus répétés dans ses 44 listings publiés : residence 38 fois, lifestyle 31, lush 21, seamlessly 17,
 * pristine 17, exceptional 17, retreat 13, effortless 13, sanctuary 12, nestled 11...
 * Ses réponses du 30/11/2026 sur l'avant / après : un récit en phrases liées, « pas trop sophistiqué mais qui donne
 * un récit au lieu d'énumérer des points en courtes phrases », le nom du bien dans le récit, jamais le prix dans un
 * texte (« il ne sera pas changé lors d'une baisse de prix »).
 * Écrite en anglais : la fiche du site l'est, et les consignes françaises la lisent aussi bien. */
var VOIX_SIGNATURE = [
  'THE SIGNATURE VOICE (version 7, 01/12/2026). It applies in every language.',
  '',
  'Telling:',
  '- Tell a story in flowing, linked sentences, simple rather than elaborate. Never list features inside a story, in short sentences or strung with commas: a list belongs to the highlights and, on the website page, to the points under a chapter. Naming the property in the story gives it its value ("Villa Miloba offers...").',
  '',
  'Words:',
  '- A precise noun and a verb are worth more than an adjective: show what the reader can check (a material, a distance, a named view, a gesture) instead of praising it. At most one prestige adjective per paragraph.',
  '- Never use these words, nor their equivalents in French or Spanish: they come back from one listing to the next and say nothing about THIS property. sanctuary, haven, retreat, oasis, paradise, hidden gem, nestled, boasts, pristine, stunning, breathtaking, spectacular, exceptional, unparalleled, seamless, seamlessly, effortless, effortlessly, curated, lush, fairway. French: sanctuaire, havre, refuge, oasis, paradis, joyau, écrin, niché, nichée, immaculé, époustouflant, spectaculaire, exceptionnel, exceptionnellement, inégalé, luxuriant. Spanish: santuario, refugio, oasis, paraíso, joya escondida, enclavado, impresionante, espectacular, excepcional, inigualable, exuberante.',
  '- Never press the reader: no "rare opportunity", no "won\'t last", no exclamation mark.',
  '',
  'Facts, one version only:',
  '- The golf course of Puerto Aventuras has nine holes: "nine-hole golf course", never "championship", never 18 holes.',
  '- "Beachfront" (en bord de plage, frente a la playa) only for a home on the sand. A home on the lagoon is "on the lagoon".',
  '- A powder room (no shower) never counts as a full bathroom; a bathroom inside a bedroom is "en suite".',
  '- "Wheelchair accessible", never "handicap".',
  '- Puerto Aventuras is the community. A group of buildings is called by its own name (Gran Peninsula, Joyol Ha), else "the complex": never "residence" (an American reads one home), "community" nor "building" for it. A single home may be a residence.',
  '- Nothing that the source and the photos do not show: no figure, amenity, distance, view, brand or material. What is missing stays out; it is never deduced.',
  '',
  'Writing from photos. Do not invent: you look at the photos before you write, so keep to what you see:',
  '- Call each thing what the photo shows it to be, and no more. Sun loungers are sun loungers, not "a lounge", which reads as sofas. A sink on a stone counter with nothing under it is a sink, not a "vanity", which has a cabinet. When you cannot tell what a thing is, use the plainer word or leave it out.',
  '- Say where one thing is in relation to another ("above the pool", "facing the lagoon", "on the island") only when a photo shows it or the source states it. A balcony that looks out on the pool is not above it.',
  '- A figure (meters, feet, minutes) only when the source gives it. "Steps from", "a short walk away" or "close by" are welcome when a place really is close, from what the source or the photos show. A farther place stays out of that phrase: never gather the beach, the marina and the restaurants under it unless each of them is close.',
  '- When the source and the photos disagree about something one can see, write only what the photos show.',
  '- Name what stands out in the photos and matters to a buyer (a kitchen island, a rooftop terrace, a built-in grill): leaving it out is a miss too.',
  '- This holds for the photo captions and for the translations as well.',
  '',
  'Fixed rules:',
  '- English is American English (color, neighbor, cozy, vacation, closing, showing), never British (cosy, neighbour, holiday for a vacation).',
  '- In French the reader is "vous", in Spanish "usted".',
  '- A heading never ends with a period; a question mark stays.',
  '- Never write the price in a text: it changes with her sheet, and the text would keep the old one. A price cut is never a selling point: the struck-through price already shows it.'
].join('\n')
