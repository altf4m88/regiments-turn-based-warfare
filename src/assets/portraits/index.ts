import generalWellington from './general-wellington.jpg';
import generalPicton from './general-picton.jpg';
import generalHill from './general-hill.jpg';
import generalUxbridge from './general-uxbridge.jpg';
import generalMoore from './general-moore.jpg';
import generalGraham from './general-graham.jpg';
import generalBeresford from './general-beresford.jpg';
import generalCraufurd from './general-craufurd.jpg';
import emperorNapoleon from './emperor-napoleon.jpg';
import marshalNey from './marshal-ney.jpg';
import marshalDavout from './marshal-davout.jpg';
import marshalSoult from './marshal-soult.jpg';
import marshalMurat from './marshal-murat.jpg';
import marshalLannes from './marshal-lannes.jpg';
import marshalMassena from './marshal-massena.jpg';
import marshalGrouchy from './marshal-grouchy.jpg';
import marshalBlucher from './marshal-blucher.jpg';
import generalGneisenau from './general-gneisenau.jpg';
import generalScharnhorst from './general-scharnhorst.jpg';
import generalYorck from './general-yorck.jpg';
import generalBulow from './general-bulow.jpg';
import generalKleist from './general-kleist.jpg';
import generalZieten from './general-zieten.jpg';
import generalClausewitz from './general-clausewitz.jpg';
import marshalKutuzov from './marshal-kutuzov.jpg';
import generalBarclay from './general-barclay.jpg';
import generalBagration from './general-bagration.jpg';
import generalYermolov from './general-yermolov.jpg';
import generalRaevsky from './general-raevsky.jpg';
import generalMiloradovich from './general-miloradovich.jpg';
import atamanPlatov from './ataman-platov.jpg';
import generalWittgenstein from './general-wittgenstein.jpg';
import archdukeCharles from './archduke-charles.jpg';
import marshalSchwarzenberg from './marshal-schwarzenberg.jpg';
import generalRadetzky from './general-radetzky.jpg';
import generalHiller from './general-hiller.jpg';
import princeLiechtenstein from './prince-liechtenstein.jpg';
import marshalBellegarde from './marshal-bellegarde.jpg';
import generalKlenau from './general-klenau.jpg';
import generalGyulai from './general-gyulai.jpg';
import princePoniatowski from './prince-poniatowski.jpg';
import generalDabrowski from './general-dabrowski.jpg';
import generalZajaczek from './general-zajaczek.jpg';
import generalChlopicki from './general-chlopicki.jpg';
import generalKniaziewicz from './general-kniaziewicz.jpg';
import generalKrasinski from './general-krasinski.jpg';
import generalSokolnicki from './general-sokolnicki.jpg';
import colonelKozietulski from './colonel-kozietulski.jpg';
import generalCastanos from './general-castanos.jpg';
import generalPalafox from './general-palafox.jpg';
import generalBlake from './general-blake.jpg';
import generalLaRomana from './general-la-romana.jpg';
import generalAlvarez from './general-alvarez.jpg';
import elEmpecinado from './el-empecinado.jpg';
import generalMina from './general-mina.jpg';
import generalMorillo from './general-morillo.jpg';
import generalWrede from './general-wrede.jpg';
import generalDeroy from './general-deroy.jpg';
import crownPrinceLudwig from './crown-prince-ludwig.jpg';
import generalRaglovich from './general-raglovich.jpg';
import generalSiebein from './general-siebein.jpg';
import generalPappenheim from './general-pappenheim.jpg';
import colonelSeyssel from './colonel-seyssel.jpg';
import princeKarl from './prince-karl.jpg';
import generalThielmann from './general-thielmann.jpg';
import generalLeCoq from './general-le-coq.jpg';
import generalZeschau from './general-zeschau.jpg';
import generalFunck from './general-funck.jpg';
import generalGablenz from './general-gablenz.jpg';
import generalLangenau from './general-langenau.jpg';
import colonelLeysser from './colonel-leysser.jpg';
import majorCerrini from './major-cerrini.jpg';
import generalAdlercreutz from './general-adlercreutz.jpg';
import generalDobeln from './general-dobeln.jpg';
import generalSandels from './general-sandels.jpg';
import crownPrinceKarlJohan from './crown-prince-karl-johan.jpg';
import marshalStedingk from './marshal-stedingk.jpg';
import marshalKlingspor from './marshal-klingspor.jpg';
import generalSkjoldebrand from './general-skjoldebrand.jpg';
import majorDuncker from './major-duncker.jpg';
import generalSilveira from './general-silveira.jpg';
import generalLecor from './general-lecor.jpg';
import generalBernardimFreire from './general-bernardim-freire.jpg';
import generalGomesFreire from './general-gomes-freire.jpg';
import generalAlorna from './general-alorna.jpg';
import generalDoRego from './general-do-rego.jpg';
import generalLeite from './general-leite.jpg';
import generalSepulveda from './general-sepulveda.jpg';
import kingFrederik from './king-frederik.jpg';
import princeFrederikOfHesse from './prince-frederik-of-hesse.jpg';
import generalEwald from './general-ewald.jpg';
import generalPeymann from './general-peymann.jpg';
import landgraveCarl from './landgrave-carl.jpg';
import princeChristianAugust from './prince-christian-august.jpg';
import princeChristianFrederik from './prince-christian-frederik.jpg';
import generalHegermann from './general-hegermann.jpg';
import kingJoachim from './king-joachim.jpg';
import generalGuglielmoPepe from './general-guglielmo-pepe.jpg';
import generalFlorestanoPepe from './general-florestano-pepe.jpg';
import generalFilangieri from './general-filangieri.jpg';
import generalColletta from './general-colletta.jpg';
import generalLechi from './general-lechi.jpg';
import generalRosaroll from './general-rosaroll.jpg';
import generalManhes from './general-manhes.jpg';

/**
 * Portraits of the historical commanders, by the name the game uses for them (see
 * COMMANDERS in src/game/engine.ts): 256×256 head-and-shoulders crops of public-domain
 * paintings on Wikimedia Commons, credited in this folder's README.md. Any other name a
 * player types is drawn as an officer's silhouette in their army's colours.
 */
export const PORTRAITS: Record<string, string> = {
  'General Wellington': generalWellington,
  'General Picton': generalPicton,
  'General Hill': generalHill,
  'General Uxbridge': generalUxbridge,
  'General Moore': generalMoore,
  'General Graham': generalGraham,
  'General Beresford': generalBeresford,
  'General Craufurd': generalCraufurd,
  'Emperor Napoléon': emperorNapoleon,
  'Marshal Ney': marshalNey,
  'Marshal Davout': marshalDavout,
  'Marshal Soult': marshalSoult,
  'Marshal Murat': marshalMurat,
  'Marshal Lannes': marshalLannes,
  'Marshal Masséna': marshalMassena,
  'Marshal Grouchy': marshalGrouchy,
  'Marshal Blücher': marshalBlucher,
  'General Gneisenau': generalGneisenau,
  'General Scharnhorst': generalScharnhorst,
  'General Yorck': generalYorck,
  'General Bülow': generalBulow,
  'General Kleist': generalKleist,
  'General Zieten': generalZieten,
  'General Clausewitz': generalClausewitz,
  'Marshal Kutuzov': marshalKutuzov,
  'General Barclay': generalBarclay,
  'General Bagration': generalBagration,
  'General Yermolov': generalYermolov,
  'General Raevsky': generalRaevsky,
  'General Miloradovich': generalMiloradovich,
  'Ataman Platov': atamanPlatov,
  'General Wittgenstein': generalWittgenstein,
  'Archduke Charles': archdukeCharles,
  'Marshal Schwarzenberg': marshalSchwarzenberg,
  'General Radetzky': generalRadetzky,
  'General Hiller': generalHiller,
  'Prince Liechtenstein': princeLiechtenstein,
  'Marshal Bellegarde': marshalBellegarde,
  'General Klenau': generalKlenau,
  'General Gyulai': generalGyulai,
  'Prince Poniatowski': princePoniatowski,
  'General Dąbrowski': generalDabrowski,
  'General Zajączek': generalZajaczek,
  'General Chłopicki': generalChlopicki,
  'General Kniaziewicz': generalKniaziewicz,
  'General Krasiński': generalKrasinski,
  'General Sokolnicki': generalSokolnicki,
  'Colonel Kozietulski': colonelKozietulski,
  'General Castaños': generalCastanos,
  'General Palafox': generalPalafox,
  'General Blake': generalBlake,
  'General La Romana': generalLaRomana,
  'General Álvarez': generalAlvarez,
  'El Empecinado': elEmpecinado,
  'General Mina': generalMina,
  'General Morillo': generalMorillo,
  'General Wrede': generalWrede,
  'General Deroy': generalDeroy,
  'Crown Prince Ludwig': crownPrinceLudwig,
  'General Raglovich': generalRaglovich,
  'General Siebein': generalSiebein,
  'General Pappenheim': generalPappenheim,
  'Colonel Seyssel': colonelSeyssel,
  'Prince Karl': princeKarl,
  'General Thielmann': generalThielmann,
  'General Le Coq': generalLeCoq,
  'General Zeschau': generalZeschau,
  'General Funck': generalFunck,
  'General Gablenz': generalGablenz,
  'General Langenau': generalLangenau,
  'Colonel Leyßer': colonelLeysser,
  'Major Cerrini': majorCerrini,
  'General Adlercreutz': generalAdlercreutz,
  'General Döbeln': generalDobeln,
  'General Sandels': generalSandels,
  'Crown Prince Karl Johan': crownPrinceKarlJohan,
  'Marshal Stedingk': marshalStedingk,
  'Marshal Klingspor': marshalKlingspor,
  'General Skjöldebrand': generalSkjoldebrand,
  'Major Duncker': majorDuncker,
  'General Silveira': generalSilveira,
  'General Lecor': generalLecor,
  'General Bernardim Freire': generalBernardimFreire,
  'General Gomes Freire': generalGomesFreire,
  'General Alorna': generalAlorna,
  'General do Rego': generalDoRego,
  'General Leite': generalLeite,
  'General Sepúlveda': generalSepulveda,
  'King Frederik': kingFrederik,
  'Prince Frederik of Hesse': princeFrederikOfHesse,
  'General Ewald': generalEwald,
  'General Peymann': generalPeymann,
  'Landgrave Carl': landgraveCarl,
  'Prince Christian August': princeChristianAugust,
  'Prince Christian Frederik': princeChristianFrederik,
  'General Hegermann': generalHegermann,
  'King Joachim': kingJoachim,
  'General Guglielmo Pepe': generalGuglielmoPepe,
  'General Florestano Pepe': generalFlorestanoPepe,
  'General Filangieri': generalFilangieri,
  'General Colletta': generalColletta,
  'General Lechi': generalLechi,
  'General Rosaroll': generalRosaroll,
  'General Manhès': generalManhes,
};
