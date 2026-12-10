/**
 * Builds the people that « Images » and « Point commun » show: a photo, a name, what they do.
 *   node scripts/people.mjs
 * Who: people with a photo on Wikidata and an article on French Wikipedia, ranked by how much that
 * article was read when it was among the most read of a month, since 2020; the most read are the
 * easiest. Photos are shown
 * straight from Wikimedia Commons, with their author and licence. Writes
 * src/game/questions/people.json: what each trait is called, then one person a line, the best known
 * first. The game makes the questions out of them (src/game/people.ts). What it fetches is kept in node_modules/.cache/people/, so a second run is fast:
 * delete that folder to start afresh.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const cache = root + "node_modules/.cache/people/";
mkdirSync(cache, { recursive: true });
const HEADERS = { "User-Agent": "FastocheBuilder/1.0 (https://github.com/aldn-io/Fastoche)" };

/** How many to keep: the most read. */
const MOST = 8000;
/** Born after that, a child: left out. */
const YOUNGEST = 2008;
/** The last full month of reading. */
const TO = "20261130";
/** The width Commons is asked for: about twice what a phone shows. */
const WIDTH = 500;

async function get(url, as = "json") {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return as === "json" ? res.json() : res.text();
    if (res.status === 404) return null;
    if (tries === 8) throw new Error(`${res.status} ${url}`);
    const wait = Number(res.headers.get("retry-after")) || 2 * (tries + 1);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

/** A step's result, fetched once. */
async function kept(name, fetcher) {
  const file = cache + name;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const value = await fetcher();
  writeFileSync(file, JSON.stringify(value));
  return value;
}

/** Runs `job` on every item, a few at a time. */
async function each(items, job, at = 8) {
  let next = 0;
  await Promise.all(
    Array.from({ length: at }, async () => {
      while (next < items.length) await job(items[next++]);
    }),
  );
}

const qlever = (query) =>
  get(
    "https://qlever.dev/api/wikidata?query=" +
      encodeURIComponent(
        "PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> " +
          "PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX schema: <http://schema.org/> " +
          "PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> " +
          query,
      ),
  ).then((r) => r.results.bindings);
const id = (uri) => uri.slice(uri.lastIndexOf("/") + 1);

// Everyone with a photo and a French article, a little known at least.
const humans = await kept("humans.json", async () =>
  (
    await qlever(`SELECT ?p ?title ?en ?n (SAMPLE(?img) AS ?image) (SAMPLE(?s) AS ?sex) (SAMPLE(?b) AS ?born)
      (SAMPLE(?d) AS ?dead) (GROUP_CONCAT(DISTINCT STR(?job); SEPARATOR=" ") AS ?jobs) WHERE {
      ?p wdt:P31 wd:Q5 ; wikibase:sitelinks ?n ; wdt:P18 ?img . FILTER(?n >= 20)
      ?art schema:about ?p ; schema:isPartOf <https://fr.wikipedia.org/> ; schema:name ?title .
      OPTIONAL { ?p rdfs:label ?en . FILTER(LANG(?en) = "en") }
      OPTIONAL { ?p wdt:P21 ?s } OPTIONAL { ?p wdt:P569 ?b } OPTIONAL { ?p wdt:P570 ?d } OPTIONAL { ?p wdt:P106 ?job }
    } GROUP BY ?p ?title ?en ?n`)
  ).map((b) => ({
    id: id(b.p.value),
    title: b.title.value,
    en: b.en?.value,
    links: Number(b.n.value),
    image: decodeURIComponent(id(b.image.value)),
    sex: b.sex && id(b.sex.value),
    born: b.born && Number(b.born.value.slice(0, b.born.value.indexOf("-", 1))),
    dead: !!b.dead,
    jobs: (b.jobs?.value ?? "").split(" ").filter(Boolean).map(id),
  })),
);

/**
 * What they are known for, in the order it is told: a singer who acts is a singer. The wrong
 * answers come from the same family.
 */
const FAMILIES = {
  // Vloggers, YouTubers, streamers, TikTokers, influencers, internet celebrities, reality TV, socialites.
  online: ["Q4110598", "Q17125263", "Q57414145", "Q94791573", "Q2906862", "Q2045208", "Q27658988", "Q512314"],
  sport: ["Q2066131"],
  music: ["Q639669", "Q177220", "Q2252262", "Q36834"],
  screen: ["Q33999", "Q2526255", "Q947873", "Q245068", "Q17125263", "Q3282637", "Q4610556"],
  power: ["Q82955", "Q116", "Q1097498", "Q2478141", "Q189290", "Q47064"],
  science: ["Q901", "Q205375", "Q81096", "Q11631", "Q11900058"],
  letters: ["Q36180", "Q4964182", "Q1930187"],
  art: ["Q1028181", "Q1281618", "Q42973", "Q33231", "Q483501"],
  business: ["Q43845"],
  faith: ["Q250867"],
  crime: ["Q484188", "Q16266334", "Q2159907", "Q12039"],
};
/** Known for adult films: only shown in the adult rounds, ranked apart. */
const NEVER_JOBS = ["Q488111"];
/** How many of them to keep, the best known. */
const ADULTS = 400;
/** Before that, a cleric's picture is a painting of a saint: only those photographed are kept. */
const PHOTOGRAPHED = 1830;
/**
 * Left out by hand, by the title of their French article: the founders of religions, whose pictures
 * are only depictions, and Muhammad's would offend. Popes and other clerics stay, once photographed.
 */
const NEVER = ["Jésus de Nazareth", "Mahomet", "Siddhartha Gautama", "Moïse", "Marie (mère de Jésus)"];

/**
 * What « Point commun » asks: an occupation on Wikidata, or one under it, in its family; then what a
 * group of them is called, men or mixed and women only, in French and English.
 */
const TRAITS = {
  football: ["sport", ["Q937857"], "des footballeurs", "des footballeuses", "footballers"],
  tennis: ["sport", ["Q10833314"], "des joueurs de tennis", "des joueuses de tennis", "tennis players"],
  basket: ["sport", ["Q3665646"], "des basketteurs", "des basketteuses", "basketball players"],
  rugby: ["sport", ["Q14089670"], "des joueurs de rugby", "des joueuses de rugby", "rugby players"],
  cycling: ["sport", ["Q2309784"], "des cyclistes", "des cyclistes", "cyclists"],
  racing: ["sport", ["Q10841764", "Q378622", "Q3014296"], "des pilotes de course", "des pilotes de course", "racing drivers"],
  boxing: ["sport", ["Q11338576"], "des boxeurs", "des boxeuses", "boxers"],
  swimming: ["sport", ["Q10843402"], "des nageurs", "des nageuses", "swimmers"],
  athletics: ["sport", ["Q11513337"], "des champions d'athlétisme", "des championnes d'athlétisme", "track and field athletes"],
  judo: ["sport", ["Q6665249"], "des judokas", "des judokas", "judokas"],
  handball: ["sport", ["Q12840545"], "des handballeurs", "des handballeuses", "handball players"],
  golf: ["sport", ["Q11303721"], "des golfeurs", "des golfeuses", "golfers"],
  skiing: ["sport", ["Q4144610"], "des skieurs", "des skieuses", "alpine skiers"],
  hockey: ["sport", ["Q11774891"], "des joueurs de hockey", "des joueuses de hockey", "ice hockey players"],
  mma: ["sport", ["Q11607585"], "des combattants de MMA", "des combattantes de MMA", "MMA fighters"],
  wrestling: ["sport", ["Q13474373"], "des catcheurs", "des catcheuses", "pro wrestlers"],
  chess: ["sport", ["Q10873124"], "des joueurs d'échecs", "des joueuses d'échecs", "chess players"],
  singer: ["music", ["Q177220"], "des chanteurs", "des chanteuses", "singers"],
  rapper: ["music", ["Q2252262"], "des rappeurs", "des rappeuses", "rappers"],
  dj: ["music", ["Q130857"], "des DJ", "des DJ", "DJs"],
  pianist: ["music", ["Q486748"], "des pianistes", "des pianistes", "pianists"],
  composer: ["music", ["Q36834"], "des compositeurs", "des compositrices", "composers"],
  guitarist: ["music", ["Q855091"], "des guitaristes", "des guitaristes", "guitarists"],
  conductor: ["music", ["Q158852"], "des chefs d'orchestre", "des cheffes d'orchestre", "conductors"],
  actor: ["screen", ["Q33999"], "des acteurs", "des actrices", "actors"],
  director: ["screen", ["Q2526255"], "des réalisateurs", "des réalisatrices", "film directors"],
  comedian: ["screen", ["Q245068"], "des humoristes", "des humoristes", "comedians"],
  host: ["screen", ["Q947873"], "des animateurs télé", "des animatrices télé", "TV presenters"],
  model: ["screen", ["Q4610556"], "des mannequins", "des mannequins", "models"],
  youtuber: ["online", ["Q17125263"], "des youtubeurs", "des youtubeuses", "YouTubers"],
  streamer: ["online", ["Q57414145"], "des streamers", "des streameuses", "streamers"],
  politician: ["power", ["Q82955"], "des hommes politiques", "des femmes politiques", "politicians"],
  soldier: ["power", ["Q47064"], "des militaires", "des militaires", "soldiers"],
  astronaut: ["science", ["Q11631"], "des astronautes", "des astronautes", "astronauts"],
  physicist: ["science", ["Q169470"], "des physiciens", "des physiciennes", "physicists"],
  mathematician: ["science", ["Q170790"], "des mathématiciens", "des mathématiciennes", "mathematicians"],
  chemist: ["science", ["Q593644"], "des chimistes", "des chimistes", "chemists"],
  physician: ["science", ["Q39631"], "des médecins", "des médecins", "doctors"],
  philosopher: ["science", ["Q4964182"], "des philosophes", "des philosophes", "philosophers"],
  economist: ["science", ["Q188094"], "des économistes", "des économistes", "economists"],
  inventor: ["science", ["Q205375"], "des inventeurs", "des inventrices", "inventors"],
  writer: ["letters", ["Q36180"], "des écrivains", "des écrivaines", "writers"],
  poet: ["letters", ["Q49757"], "des poètes", "des poétesses", "poets"],
  journalist: ["letters", ["Q1930187"], "des journalistes", "des journalistes", "journalists"],
  cartoonist: ["letters", ["Q1114448", "Q715301"], "des dessinateurs de BD", "des dessinatrices de BD", "cartoonists"],
  painter: ["art", ["Q1028181"], "des peintres", "des peintres", "painters"],
  sculptor: ["art", ["Q1281618"], "des sculpteurs", "des sculptrices", "sculptors"],
  photographer: ["art", ["Q33231"], "des photographes", "des photographes", "photographers"],
  architect: ["art", ["Q42973"], "des architectes", "des architectes", "architects"],
  fashion: ["art", ["Q3501317"], "des créateurs de mode", "des créatrices de mode", "fashion designers"],
  cook: ["art", ["Q3499072"], "des chefs cuisiniers", "des cheffes cuisinières", "chefs"],
  business: ["business", ["Q43845"], "des hommes d'affaires", "des femmes d'affaires", "businesspeople"],
  musician: ["music", ["Q639669"], "des musiciens", "des musiciennes", "musicians"],
  dancer: ["art", ["Q5716684"], "des danseurs", "des danseuses", "dancers"],
  skater: ["sport", ["Q13219587"], "des patineurs", "des patineuses", "figure skaters"],
  gymnast: ["sport", ["Q16947675"], "des gymnastes", "des gymnastes", "gymnasts"],
  pingpong: ["sport", ["Q13382519"], "des pongistes", "des pongistes", "table tennis players"],
  sailor: ["sport", ["Q476246"], "des navigateurs", "des navigatrices", "sailors"],
  referee: ["sport", ["Q202648"], "des arbitres", "des arbitres", "referees"],
  aviator: ["science", ["Q2095549"], "des aviateurs", "des aviatrices", "aviators"],
  scientist: ["science", ["Q901"], "des scientifiques", "des scientifiques", "scientists"],
  engineer: ["science", ["Q81096"], "des ingénieurs", "des ingénieures", "engineers"],
  historian: ["letters", ["Q201788"], "des historiens", "des historiennes", "historians"],
  lawyer: ["power", ["Q40348", "Q16533"], "des avocats", "des avocates", "lawyers"],
  diplomat: ["power", ["Q193391"], "des diplomates", "des diplomates", "diplomats"],
  aristocrat: ["power", ["Q2478141"], "des aristocrates", "des aristocrates", "aristocrats"],
  spouse: ["power", [], "des conjoints de chefs d'État", "des premières dames", "spouses of heads of state"],
  miss: ["online", ["Q18581305"], "des Miss", "des Miss", "beauty queens"],
  celebrity: ["online", ["Q512314"], "des personnalités médiatiques", "des personnalités médiatiques", "media personalities"],
  nfl: ["sport", ["Q19204627"], "des joueurs de football américain", "des joueuses de football américain", "American football players"],
  fencing: ["sport", ["Q13381863"], "des escrimeurs", "des escrimeuses", "fencers"],
  volley: ["sport", ["Q15117302"], "des volleyeurs", "des volleyeuses", "volleyball players"],
  kin: ["online", [], "des proches de célébrités", "des proches de célébrités", "relatives of famous people"],
  porn: ["adult", NEVER_JOBS, "des acteurs X", "des actrices X", "adult film actors"],
  criminal: ["crime", ["Q484188", "Q2159907"], "des criminels", "des criminelles", "criminals"],
  coach: ["sport", ["Q41583", "Q628099"], "des entraîneurs", "des entraîneuses", "coaches"],
  royal: ["power", [], "des membres de familles royales", "des membres de familles royales", "royals"],
  religious: ["faith", ["Q250867"], "des religieux", "des religieuses", "religious figures"],
  explorer: ["science", ["Q11900058"], "des explorateurs", "des exploratrices", "explorers"],
  activist: ["power", ["Q15253558"], "des militants", "des militantes", "activists"],
  reality: ["online", ["Q27658988"], "des candidats de téléréalité", "des candidates de téléréalité", "reality TV stars"],
  influencer: ["online", ["Q2906862", "Q94791573", "Q2045208"], "des influenceurs", "des influenceuses", "influencers"],
};

/**
 * How the short description on Wikidata says it: « acteur américain », « footballeur portugais ».
 * That is what someone is known for; the occupations on Wikidata list all they ever did (Tom Cruise
 * is a musician there).
 */
const SAID = {
  nfl: /football américain|quarterback/, fencing: /escrime/, volley: /volley/,
  football: /soccer|footballeu|\bfootball\b(?! américain)/, tennis: /tennis(?! de table)/, basket: /basket/, rugby: /rugby/,
  cycling: /cycliste/, racing: /formule 1|pilote (automobile|de (vitesse|moto|rallye|course))|pilote moto|motocycliste/, boxing: /boxeu/, swimming: /nageu/,
  athletics: /athlète|trail|coureu(r|se) à pied|sprinte|perchiste|sauteu(r|se) en|lanceu(r|se) de|décathlon|heptathl|marathon|coureu(r|se) de (demi-)?fond|de haies/,
  judo: /judoka/, handball: /handball/, golf: /golfeu/, skiing: /skieu/, hockey: /hockey/,
  mma: /arts? martiaux mixtes|\bMMA\b/, skater: /patineu|danseu(r|se) sur glace/, gymnast: /gymnaste/,
  pingpong: /pongiste|tennis de table/, sailor: /skipper|régatier|navigatrice|navigateur(?! et explorat)/, referee: /arbitre/, wrestling: /catcheu/, chess: /joueu(r|se) d'échecs|échéphile|grand maître/,
  singer: /chanteu|chansonni|artiste de variétés|cantatrice|ténor|soprano|baryton/,
  musician: /musicien|violoncelliste|violoniste|batteu|bassiste|saxophoniste|trompettiste|producteur de musique|claviériste/,
  dancer: /danseu(r|se)(?! sur glace)|chorégraphe|ballerine/, rapper: /rappeu/, dj: /\bDJ\b|disc[- ]jockey/, pianist: /pianiste/,
  composer: /compositeu|compositrice/, guitarist: /guitariste/, conductor: /chef(fe)? d'orchestre/,
  actor: /acteur|actrice|comédien|personnalité (\S+ )?du (milieu du )?cinéma/, director: /réalisat(eur|rice)|cinéaste/, comedian: /humoriste/,
  host: /animat(eur|rice)|présentat(eur|rice)/, model: /mannequin/, youtuber: /youtubeu|vidéaste|créat(eur|rice) de contenu/, streamer: /streame/,
  politician: /(homme|femme|personnalité|leader|dirigeant(e)?) politique|politicien|dictat|dirigeant suprême|président(e)? (des|du|de la|de l')|ministre|secrétaire d'[ÉE]tat|député|sénat|(homme|femme|chef) d'[ÉE]tat|chancelier|chef du gouvernement/,
  royal: /(?<!\p{L})(roi|reine|empereur|impératrice|monarque|souverain|souveraine|pharaon|tsar|tsarine|sultan|chah|shah|émir|prince|princesse|infante?|archiduc|archiduchesse)(?!\p{L})|famille (royale?|impériale|princière)|héritier du trône/,
  aristocrat: /aristocrate|(?<!\p{L})noble(?!\p{L})|noblesse|favorite|courtisane|(?<!\p{L})(duc|duchesse|comte|comtesse|marquis|marquise|baron|baronne)(?!\p{L})/,
  spouse: /premi(ère|er) dame|deuxième dame|premier gentleman|épouse d(u|e l')(président|chef)|épouse d'Emmanuel Macron/,
  miss: /\bmiss\b|concours de beauté/,
  celebrity: /personnalité (médiatique|mondaine|publique|de la télévision)|mondaine|socialite|people\b/,
  porn: /pornograph|(acteur|actrice|réalisat(eur|rice)|star|vedette) (de films? )?(X|porno)(?!\p{L})|films? (pour adultes|X)(?!\p{L})/,
  criminal: /criminel|faussaire|brigand|condamnée? |escroqu|tueu(r|se) en série|trafiquant|gangster|mafieu|braqueu|terroriste|meurtri|assassin|escroc/,
  coach: /entraîneu/,
  religious: /\bpape\b|carmélite|religieu|(?<![\p{L}-])sainte?(?![\p{L}-])|prélat|ecclésiastique|gourou|mystique|pasteur|prêtre|évêque|cardinal|imam|rabbin|moine|religieuse|théologien|dalaï-lama|\bsainte? (catholique|chrétien|patron)/,
  explorer: /explorat|aventuri/, aviator: /aviat(eur|rice)|pilote (d'avion|de chasse|d'essai)/,
  scientist: /scientifique|biolog|généticien|astronome|astrophysicien|biochimiste|climatolog|sociolog|anthropolog|psychanalyste|psycholog|linguiste|géographe|ethnolog|criminolog|politolog|naturaliste|botaniste|zoolog|géolog/,
  engineer: /ingénieu/, historian: /historien/, lawyer: /avocat|juriste|magistrat|\bjuge\b/, diplomat: /diplomate|ambassad/,
  activist: /militant|syndicaliste|activiste|résistant|révolutionnaire/,
  reality: /téléréalité|télé-réalité/,
  influencer: /influenceu|médias sociaux|réseaux sociaux|instagrameu|tiktokeu/,
  soldier: /militaire|homme de guerre|tireur d'élite|(?<!(directeur|secrétaire|procureur|consul|gouverneur|président-directeur) )\bgénéral\b|officier|soldat|maréchal|amiral/, astronaut: /astronaute|cosmonaute|spationaute/,
  physicist: /physicien/, mathematician: /mathématicien/, chemist: /chimiste/, physician: /médecin|neurolog|infectiolog|endocrinolog|psychiatre|chirurgien|cardiolog|virolog|cancérolog|pédiatre/,
  philosopher: /philosophe/, economist: /économiste/, inventor: /invent(eur|rice)/,
  writer: /écrivain|romanci|(homme|femme) de lettres|diariste|(?<!-)aut(eur|rice)(?!-compositeur| de bande)|dramaturge|essayiste/,
  poet: /poète|poétesse/, journalist: /journaliste|éditorialiste|chroniqueu|reporter/, cartoonist: /dessinat|bande dessinée|bédéiste|mangaka/,
  painter: /peintre/, sculptor: /sculpt/, photographer: /photographe/, architect: /architecte/,
  fashion: /couturi|styliste|créat(eur|rice)( \S+)? de mode/, cook: /cuisini|chef(fe)? étoilé/,
  business: /(homme|femme) d'affaires?|monde des affaires|dirigeante? d'entreprises?|financi(er|ère)|banqui|co-?fondat|entrepreneu|chef d'entreprise|milliardaire|\bPDG\b|industriel|trader|oligarque|homme de presse/,
  kin: /(?<!\p{L})(première |deuxième |seconde |ex-)?(fils|fille|mère|père|femme|épouse|veuve|mari|frère|sœur|petite?-fille|petit-fils|nièce|neveu|enfant)( aînée?| cadette?)? d(e |')(?![ÉE]tat|lettres|ménage|science|théâtre|loi|guerre|affaires|chambre|compagnie)/,
};

const roots = Object.values(FAMILIES).flat().concat(NEVER_JOBS);
const families = await kept("jobs.json", async () => {
  const rows = await qlever(
    `SELECT DISTINCT ?occ ?root WHERE { VALUES ?root { ${roots.map((r) => `wd:${r}`).join(" ")} } ?occ wdt:P279* ?root }`,
  );
  const map = {};
  for (const r of rows) (map[id(r.occ.value)] ??= []).push(id(r.root.value));
  return map;
});
const under = await kept("traits.json", async () => {
  const all = Object.values(TRAITS).flatMap(([, ids]) => ids);
  const rows = await qlever(
    `SELECT DISTINCT ?occ ?root WHERE { VALUES ?root { ${all.map((r) => `wd:${r}`).join(" ")} } ?occ wdt:P279* ?root }`,
  );
  const map = {};
  for (const r of rows) (map[id(r.occ.value)] ??= []).push(id(r.root.value));
  return map;
});
/** The traits of « Point commun » someone has, by their occupations. */
const traitsOf = ({ jobs }) => {
  const roots = new Set(jobs.flatMap((j) => under[j] ?? []));
  return Object.keys(TRAITS).filter((k) => TRAITS[k][1].some((r) => roots.has(r)));
};

/** Known for what Wikidata does not say as their occupation. */
const FAMILY_OF = Object.fromEntries(
  [
    "Xavier Dupont de Ligonnès", "Marc Dutroux", "Michel Fourniret", "Nordahl Lelandais", "Guy Georges",
    "Mohammed Merah", "Jacques Mesrine", "Albert Spaggiari", "Rédoine Faïd", "Dominique Pelicot",
    "Joël Le Scouarnec", "Émile Louis", "Francis Heaulme", "Patrice Alègre", "Thierry Paulin", "Jonathann Daval",
    "Cédric Jubillar", "Jean-Claude Romand",
  ].map((t) => [t, "crime"]),
);
function family({ title, jobs }) {
  if (FAMILY_OF[title]) return FAMILY_OF[title];
  const under = new Set(jobs.flatMap((j) => families[j] ?? []));
  if (NEVER_JOBS.some((r) => under.has(r))) return "adult";
  return Object.keys(FAMILIES).find((f) => FAMILIES[f].some((r) => under.has(r))) ?? null;
}

// Who French readers look up: the most read articles of each month, then each one's twelve months.
/** Views over the months an article was among the most read. */
const tops = new Map();
for (let y = 2020; y <= 2026; y++)
  for (let m = 1; m <= 12; m++) {
    const month = `${y}/${String(m).padStart(2, "0")}`;
    if (`${y}${String(m).padStart(2, "0")}` > TO.slice(0, 6)) continue;
    const top = await kept(`top-${y}-${m}.json`, () =>
      get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/fr.wikipedia/all-access/${month}/all-days`),
    );
    for (const a of top?.items?.[0]?.articles ?? []) tops.set(a.article, (tops.get(a.article) ?? 0) + a.views);
  }
/** Read about through the article on their case, not their own: its reading counts for them. */
const READ_AS = {
  "Xavier Dupont de Ligonnès": "Affaire_Dupont_de_Ligonnès",
  "Marc Dutroux": "Affaire_Dutroux",
  "Jonathann Daval": "Affaire_Daval",
  "Cédric Jubillar": "Affaire_Delphine_Jubillar",
  "Joël Le Scouarnec": "Affaire_Joël_Le_Scouarnec",
  "Jean-Claude Romand": "Affaire_Romand",
  "Dominique Pelicot": "Affaire_des_viols_de_Mazan",
};
for (const [person, article] of Object.entries(READ_AS))
  if (tops.has(article)) tops.set(person.replaceAll(" ", "_"), (tops.get(person.replaceAll(" ", "_")) ?? 0) + tops.get(article));

// Known in France mostly, so in few languages: looked up one by one among the most read.
const known = new Set(humans.map((h) => h.title.replaceAll(" ", "_")));
const extra = await kept("extra2.json", async () => {
  const titles = [...tops.keys()].filter((t) => !known.has(t) && !/^[^:_]+:/.test(t));
  const out = [];
  const batches = [];
  for (let i = 0; i < titles.length; i += 50) batches.push(titles.slice(i, i + 50));
  await each(
    batches,
    async (batch) => {
      const r = await get(
        "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&sites=frwiki&props=claims|sitelinks|labels" +
          `&languages=en&titles=${encodeURIComponent(batch.join("|"))}`,
      );
      for (const e of Object.values(r?.entities ?? {})) {
        const c = e.claims ?? {};
        const ids = (p) => (c[p] ?? []).map((x) => x.mainsnak.datavalue?.value).filter(Boolean);
        if (!ids("P31").some((v) => v.id === "Q5") || !ids("P18").length || !e.sitelinks?.frwiki) continue;
        const year = (t) => t && Number(t.time.slice(0, t.time.indexOf("-", 1)));
        out.push({
          id: e.id,
          title: e.sitelinks.frwiki.title,
          en: e.labels?.en?.value,
          links: Object.keys(e.sitelinks).length,
          image: ids("P18")[0],
          sex: ids("P21")[0]?.id,
          born: year(ids("P569")[0]),
          dead: ids("P570").length > 0,
          jobs: ids("P106").map((v) => v.id),
        });
      }
    },
    2,
  );
  return out;
});
humans.push(...extra);
const candidates = humans.filter(
  (h) =>
    // The adult ones are read in fewer languages: they are ranked apart.
    (tops.has(h.title.replaceAll(" ", "_")) || h.links >= (family(h) === "adult" ? 25 : 60)) &&
    !NEVER.includes(h.title) &&
    !(h.born > YOUNGEST) &&
    family(h) &&
    !(family(h) === "faith" && !(h.born >= PHOTOGRAPHED)),
);
/**
 * How well known: the views of the months they were among the 1,000 most read; below those, the
 * famous of the past, by how many Wikipedias have an article on them.
 */
const fame = (h) => tops.get(h.title.replaceAll(" ", "_")) ?? h.links / 1000;
const sorted = candidates.sort((a, b) => fame(b) - fame(a));
// The adult ones apart: they take no one else's place.
const ranked = [
  ...sorted.filter((h) => family(h) !== "adult").slice(0, MOST),
  ...sorted.filter((h) => family(h) === "adult").slice(0, ADULTS),
];

// The photos: their size, and who to credit.
// Kept across runs: only the photos not looked up yet are asked for.
const filesFile = cache + "files.json";
const files = existsSync(filesFile) ? JSON.parse(readFileSync(filesFile, "utf8")) : {};
{
  const out = files;
  const missing = ranked.filter((h) => !(h.id in files));
  const batches = [];
  for (let i = 0; i < missing.length; i += 40) batches.push(missing.slice(i, i + 40));
  await each(
    batches,
    async (batch) => {
      const titles = batch.map((h) => `File:${h.image}`).join("|");
      const r = await get(
        "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo" +
          `&iiprop=url|size|mime|extmetadata&iiurlwidth=${WIDTH}&titles=${encodeURIComponent(titles)}`,
      );
      const normal = Object.fromEntries((r.query.normalized ?? []).map((n) => [n.from, n.to]));
      const pages = Object.values(r.query.pages);
      for (const h of batch) {
        const title = normal[`File:${h.image}`] ?? `File:${h.image}`;
        const info = pages.find((p) => p.title === title)?.imageinfo?.[0];
        if (!info) continue;
        const meta = info.extmetadata ?? {};
        out[h.id] = {
          src: info.thumburl,
          ratio: Math.round((info.thumbwidth / info.thumbheight) * 1000) / 1000,
          mime: info.mime,
          url: info.descriptionurl,
          licence: text(meta.LicenseShortName?.value),
          author: text(meta.Artist?.value),
        };
      }
    },
    4,
  );
  writeFileSync(filesFile, JSON.stringify(files));
}
// What each is known for: the short description in French.
const saidFile = cache + "descriptions.json";
const said = existsSync(saidFile) ? JSON.parse(readFileSync(saidFile, "utf8")) : {};
{
  const missing = ranked.filter((h) => !(h.id in said));
  const batches = [];
  for (let i = 0; i < missing.length; i += 50) batches.push(missing.slice(i, i + 50));
  await each(
    batches,
    async (batch) => {
      const r = await get(
        "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=descriptions&languages=fr" +
          `&ids=${batch.map((h) => h.id).join("|")}`,
      );
      for (const h of batch) said[h.id] = r?.entities?.[h.id]?.descriptions?.fr?.value ?? "";
    },
    2,
  );
  writeFileSync(saidFile, JSON.stringify(said));
}
/** What the description says they are, in the order it says it: the first is what they are known for. */
const knownFor = (h) =>
  Object.keys(SAID)
    .map((k) => [k, (said[h.id] ?? "").replace(/’/g, "'").search(new RegExp(SAID[k].source, "iu"))])
    .filter(([, at]) => at >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([k]) => k);
/** Told by the description first; without one, by the occupations. */
const familyOf = (h) => {
  const first = knownFor(h)[0];
  return first ? TRAITS[first][0] : family(h);
};

function text(html = "") {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

// The questions
/** « Charles de Gaulle », not « Charles de Gaulle (homme politique) ». */
const name = (title) => title.replace(/\s*\(.*\)$/, "");
const free = (licence) => /public domain|^PD|CC0|no restrictions/i.test(licence);
/** Commons writes it when the author is not known, or is in the description. */
const unknown = (author) =>
  !author || author.length > 60 || /^(unknown|see |inconnu|anonym)|https?:|www\.|@/i.test(author);
/** « Karon Liu at https://www.flickr.com/… » → « Karon Liu ». */
const who = (author) => author?.replace(/\s+(at|from|on|via)\s+\S*(https?:|www\.|flickr)\S*.*$/i, "").replace(/^Photo:?\s*/i, "").replace(/\s+\d\d:\d\d, .*\(UTC\)$/, "").replace(/\.$/, "").trim();

/** A photo shown for two people is of a band: who to name? */
const shared = new Set(
  ranked.map((h) => h.image).filter((image, i, all) => all.indexOf(image) !== i),
);
/** Known for adult films, by their description: an occupation on Wikidata can be one film (George Floyd). */
const adult = (h) => knownFor(h).includes("porn");
/** Their photo on Commons shows more than a portrait: left out, by the name shown. Seen one by one. */
const UNDRESSED_PHOTOS = ["Lolo Ferrari", "Tori Black", "Jenna Haze", "Billy Herrington", "Jill Kelly", "Brent Everett", "Savanna Samson", "François Sagat", "Hannah Harper", "Sunrise Adams", "Afro Candy", "Buck Angel"];
/** Their photos are portraits on Commons; a file named like this could show more. */
const UNDRESSED = /nud|naked|nackt|topless|nsfw|sex|porn|xxx|boob|breast|lingerie|bikini|bath|shower|bed\b|erotic/i;
const people = ranked.filter((h) => {
  const f = files[h.id];
  if (shared.has(h.image)) return false;
  // Listed as such on Wikidata but known for something else: left out, as before.
  if (family(h) === "adult" && !adult(h)) return false;
  if (adult(h) && UNDRESSED_PHOTOS.includes(name(h.title))) return false;
  if (adult(h) && (UNDRESSED.test(h.image) || UNDRESSED.test(decodeURIComponent(f?.url ?? "")))) return false;
  return f && /^image\/(jpeg|png|webp)$/.test(f.mime) && f.ratio > 0.4 && f.ratio < 1.6;
});
const LEVELS = [200, 600, 1500, 3500];
/** The adult ones are fewer: their levels are their own. */
const ADULT_LEVELS = [15, 40, 75, 110];
const plain = people.filter((h) => !adult(h));
const grown = people.filter(adult);
const level = (h) => {
  const [list, steps] = adult(h) ? [grown, ADULT_LEVELS] : [plain, LEVELS];
  const rank = list.indexOf(h);
  return 1 + steps.filter((n) => rank >= n).length;
};

const lines = [...plain, ...grown].map((h) => {
  const f = files[h.id];
  // Shown under the answer even when the licence does not ask for it: the photo is someone's.
  const credit = { licence: free(f.licence) ? "domaine public" : f.licence, url: f.url, ...(unknown(who(f.author)) ? {} : { author: who(f.author) }) };
  const fr = name(h.title);
  const en = h.en && h.en !== fr ? h.en : undefined;
  const person = {
    name: fr,
    ...(en ? { en } : {}),
    level: level(h),
    family: adult(h) ? "adult" : familyOf(h),
    ...(adult(h) ? { adult: true } : {}),
    ...(h.sex === "Q6581072" ? { woman: true } : h.sex === "Q6581097" ? {} : { sex: "other" }),
    ...(h.born ? { born: h.born } : {}),
    // Known for adult films first, whatever else they did.
    traits: adult(h) ? ["porn", ...knownFor(h).filter((k) => k !== "porn")] : knownFor(h),
    // Some other thing they did: never a wrong answer for them either.
    also: traitsOf(h).filter((k) => !knownFor(h).includes(k) && !(adult(h) && k === "porn")),
    photo: { src: f.src.replace(/\?.*$/, ""), ratio: f.ratio, credit },
  };
  return JSON.stringify(person);
});
const traitsOut = Object.fromEntries(
  Object.entries(TRAITS).map(([k, [familyOf, , men, women, en]]) => [
    k,
    { family: familyOf, fr: [men, women], en, ...(familyOf === "adult" ? { adult: true } : {}) },
  ]),
);
writeFileSync(
  root + "src/game/questions/people.json",
  `{\n"traits": ${JSON.stringify(traitsOut)},\n"people": [\n${lines.join(",\n")}\n]}\n`,
);
const by = [1, 2, 3, 4, 5].map((l) => plain.filter((h) => level(h) === l).length);
const adultBy = [1, 2, 3, 4, 5].map((l) => grown.filter((h) => level(h) === l).length);
console.log(`${grown.length} adult, by level: ${adultBy}.`);
const counts = Object.keys(TRAITS).map((k) => `${k} ${people.filter((h) => knownFor(h).includes(k)).length}`);
console.log(`${people.filter((h) => !knownFor(h).length).length} without a trait.`);
console.log(counts.join(", "));
console.log(`${humans.length} people with a photo, ${candidates.length} candidates, ${people.length} kept by level: ${by}.`);
console.log(readdirSync(cache).length, "files in", cache);
