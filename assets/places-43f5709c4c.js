// Names of places in Japanese and Traditional Chinese that several resorts share, and those of the resorts that can't be opened yet.
// What only one open resort has, such as its altitudes and lifts, is in resorts/<id>/words.js. Each entry: [Japanese, Traditional Chinese].
import { lang, PLACE } from "./lang-c0a8f30c3c.js";

const TOWNS = {
  Ajigasawa: ["鰺ヶ沢町", "鰺澤町"], Hachimantai: ["八幡平市", "八幡平市"], Higashikawa: ["東川町", "東川町"], Otaru: ["小樽市", "小樽市"], Kitashiobara: ["北塩原村", "北鹽原村"], Inawashiro: ["猪苗代町", "豬苗代町"],
  Bandai: ["磐梯町", "磐梯町"], Daisen: ["大山町", "大山町"], Furano: ["富良野市", "富良野市"], Nishikawa: ["西川町", "西川町"], Kitakami: ["北上市", "北上市"], Gujo: ["郡上市", "郡上市"], Kami: ["香美町", "香美町"],
  Aomori: ["青森市", "青森市"], Nanae: ["七飯町", "七飯町"], Hida: ["飛騨市", "飛驒市"], Nasushiobara: ["那須塩原市", "那須鹽原市"], Itoigawa: ["糸魚川市", "糸魚川市"], Shizukuishi: ["雫石町", "雫石町"],
  Katsuyama: ["勝山市", "勝山市"], Asahikawa: ["旭川市", "旭川市"], Karuizawa: ["軽井沢町", "輕井澤町"], Katashina: ["片品村", "片品村"], Kawaba: ["川場村", "川場村"], Akaigawa: ["赤井川村", "赤井川村"],
  Yamanouchi: ["山ノ内町", "山之內町"], Shinano: ["信濃町", "信濃町"], Kusatsu: ["草津町", "草津町"], Nagawa: ["長和町", "長和町"], Tateshina: ["立科町", "立科町"], Chino: ["茅野市", "茅野市"], Iiyama: ["飯山市", "飯山市"],
  Minakami: ["みなかみ町", "水上町"], Minamiaizu: ["南会津町", "南會津町"], Minamiuonuma: ["南魚沼市", "南魚沼市"], Zao: ["蔵王町", "藏王町"], Onan: ["邑南町", "邑南町"], Yubari: ["夕張市", "夕張市"], Matsumoto: ["松本市", "松本市"],
  Myoko: ["妙高市", "妙高市"], Niseko: ["ニセコ町", "二世谷町"], Kutchan: ["倶知安町", "俱知安町"], Nozawaonsen: ["野沢温泉村", "野澤溫泉村"], Otaki: ["王滝村", "王瀧村"], Pippu: ["比布町", "比布町"], Rusutsu: ["留寿都村", "留壽都村"],
  Shintoku: ["新得町", "新得町"], Sapporo: ["札幌市", "札幌市"], Ueda: ["上田市", "上田市"], Tainai: ["胎内市", "胎內市"], Toyama: ["富山市", "富山市"], Semboku: ["仙北市", "仙北市"], Nagano: ["長野市", "長野市"],
  Shimukappu: ["占冠村", "占冠村"], Tsumagoi: ["嬬恋村", "嬬戀村"], Kiso: ["木祖村", "木祖村"], Yuzawa: ["湯沢町", "湯澤町"], Yamagata: ["山形市", "山形市"], Hakuba: ["白馬村", "白馬村"], Otari: ["小谷村", "小谷村"], Omachi: ["大町市", "大町市"],
};
const REGIONS = {
  Japan: ["日本", "日本"], Hokkaido: ["北海道", "北海道"], Aomori: ["青森県", "青森縣"], Iwate: ["岩手県", "岩手縣"], Miyagi: ["宮城県", "宮城縣"], Akita: ["秋田県", "秋田縣"], Yamagata: ["山形県", "山形縣"], Fukushima: ["福島県", "福島縣"],
  Tochigi: ["栃木県", "栃木縣"], Gunma: ["群馬県", "群馬縣"], Niigata: ["新潟県", "新潟縣"], Toyama: ["富山県", "富山縣"], Fukui: ["福井県", "福井縣"], Nagano: ["長野県", "長野縣"], Gifu: ["岐阜県", "岐阜縣"],
  Hyogo: ["兵庫県", "兵庫縣"], Tottori: ["鳥取県", "鳥取縣"], Shimane: ["島根県", "島根縣"],
};
const AREAS = {
  "Hakuba Valley": ["白馬バレー", "白馬山谷"], "Shiga Kogen": ["志賀高原", "志賀高原"], "Lake Shirakaba": ["白樺湖", "白樺湖"], Myoko: ["妙高高原", "妙高高原"], Madarao: ["斑尾", "斑尾"], Niseko: ["ニセコ", "二世谷"], Sapporo: ["札幌", "札幌"],
  Yuzawa: ["湯沢", "湯澤"], Minamiuonuma: ["南魚沼", "南魚沼"], "Sugadaira Kogen": ["菅平高原", "菅平高原"], Gujo: ["郡上", "郡上"], Katashina: ["片品", "片品"], Minakami: ["みなかみ", "水上"], Tsumagoi: ["嬬恋", "嬬戀"],
  Bandai: ["磐梯", "磐梯"], Minamiaizu: ["南会津", "南會津"], Itoigawa: ["糸魚川", "糸魚川"], "Kita-Shiga": ["北志賀", "北志賀"],
};
/** Resorts that can't be opened yet (js/soon.js). */
const SOON = {
  "Aomori Spring": ["青森スプリング", "青森 Spring"], "Appi Kogen": ["安比高原", "安比高原"], Asahidake: ["旭岳", "旭岳"], "Asarigawa Onsen": ["朝里川温泉", "朝里川溫泉"], Grandeco: ["グランデコ", "Grandeco"], Inawashiro: ["猪苗代", "豬苗代"],
  "Nekoma Mountain": ["ネコマ マウンテン", "貓魔 Nekoma Mountain"], "Daisen White Resort": ["だいせんホワイトリゾート", "大山 White Resort"], Furano: ["富良野", "富良野"], Gassan: ["月山", "月山"], "Geto Kogen": ["夏油高原", "夏油高原"],
  Dynaland: ["ダイナランド", "Dynaland"], Meiho: ["めいほう", "明寶"], "Takasu Snow Park": ["高鷲スノーパーク", "高鷲 Snow Park"], Washigatake: ["鷲ヶ岳", "鷲岳"], "Winghills Shirotori": ["ウイングヒルズ白鳥", "Winghills 白鳥"],
  "Hachi-Hachikita": ["ハチ・ハチ北", "Hachi・Hachikita"], "Hachimantai Resort": ["八幡平リゾート", "八幡平度假村"], Hakkoda: ["八甲田", "八甲田"], "Hakodate Nanae": ["函館七飯", "函館七飯"], "Hida Nagareha": ["ひだ流葉", "飛驒流葉"],
  "Hunter Mountain": ["ハンターマウンテン塩原", "Hunter Mountain 鹽原"], "Charmant Hiuchi": ["シャルマン火打", "Charmant 火打"], "Itoigawa Seaside Valley": ["糸魚川シーサイドバレー", "糸魚川 Seaside Valley"], "Iwate Kogen": ["岩手高原", "岩手高原"],
  "JAM Fukui Katsuyama": ["ジャム福井勝山", "JAM 福井勝山"], "Kamui Ski Links": ["カムイスキーリンクス", "神居 Ski Links"], "Karuizawa Prince": ["軽井沢プリンスホテル", "輕井澤王子大飯店"], "Katashina Kogen": ["かたしな高原", "片品高原"],
  "Marunuma Kogen": ["丸沼高原", "丸沼高原"], "Oguna Hotaka": ["オグナほたか", "Oguna 武尊"], "Oze Iwakura": ["尾瀬岩鞍", "尾瀨岩鞍"], Kawaba: ["川場", "川場"], Kiroro: ["キロロ", "Kiroro"], "Mt. Kosha": ["高社山", "高社山"], "Ryuo Ski Park": ["竜王スキーパーク", "龍王滑雪公園"],
  "Kurohime Kogen": ["黒姫高原", "黑姬高原"], "Kusatsu Onsen": ["草津温泉", "草津溫泉"], "Blanche Takayama": ["ブランシュたかやま", "Blanche 鷹山"], "Ikenotaira Snow Park": ["池の平スノーパーク", "池之平 Snow Park"], "Kurumayama Kogen": ["車山高原", "車山高原"],
  "Pilatus Tateshina": ["ピラタス蓼科", "Pilatus 蓼科"], "Shirakaba 2in1": ["しらかば2in1", "白樺 2in1"], "Shirakaba Kogen Kokusai": ["白樺高原国際", "白樺高原國際"], "Shirakabako Royal Hill": ["白樺湖ロイヤルヒル", "白樺湖 Royal Hill"], "Tateshina Tokyu": ["蓼科東急", "蓼科東急"],
  "Minakami Hodaigi": ["みなかみほうだいぎ", "水上寶台樹"], "Mt.T": ["Mt.T（谷川岳）", "Mt.T（谷川岳）"], Daikura: ["だいくら", "Daikura"], Takatsue: ["たかつえ", "Takatsue"],
  "Joetsu Kokusai": ["上越国際", "上越國際"], Maiko: ["舞子", "舞子"], "Muikamachi Hakkaisan": ["六日町八海山", "六日町八海山"], "Miyagi Zao Eboshi": ["みやぎ蔵王えぼし", "宮城藏王烏帽子"], "Mizuho Highland": ["瑞穂ハイランド", "瑞穗 Highland"],
  "Mount Racey": ["マウントレースイ", "Mount Racey"], "Mt. Norikura": ["Mt.乗鞍", "Mt. 乘鞍"], "Akakura Kanko": ["赤倉観光", "赤倉觀光"], "Akakura Onsen": ["赤倉温泉", "赤倉溫泉"], "Arai Mountain Resort": ["アライマウンテンリゾート", "新井山度假村"],
  "Ikenotaira Onsen": ["池の平温泉", "池之平溫泉"], "Kyukamura Myoko RunRun": ["休暇村妙高ルンルン", "休暇村妙高 RunRun"], "Myoko Suginohara": ["妙高杉ノ原", "妙高杉之原"], "Seki Onsen": ["関温泉", "關溫泉"],
  "Niseko Annupuri": ["ニセコアンヌプリ国際", "二世谷安努普利國際"], "Niseko Grand Hirafu": ["ニセコ東急 グラン・ヒラフ", "二世谷 Grand Hirafu 比羅夫"], "Niseko Hanazono": ["ニセコHANAZONO", "二世谷花園 Hanazono"], "Niseko Moiwa": ["ニセコモイワ", "二世谷 Moiwa"], "Niseko Village": ["ニセコビレッジ", "二世谷 Village"],
  Ontake: ["御嶽", "御嶽"], Pippu: ["ぴっぷ", "比布"], Rusutsu: ["ルスツ", "留壽都"], Sahoro: ["サホロ", "佐幌"], "Sapporo Bankei": ["さっぽろばんけい", "札幌盤溪"], "Sapporo Kokusai": ["札幌国際", "札幌國際"],
  "Sapporo Moiwayama": ["札幌藻岩山", "札幌藻岩山"], Shizukuishi: ["雫石", "雫石"], "Sugadaira Davos": ["菅平高原ダボス", "菅平高原 Davos"], "Sugadaira Pine Beak": ["菅平高原パインビーク", "菅平高原 Pine Beak"], "Sugadaira Taro": ["菅平高原太郎", "菅平高原太郎"],
  Tainai: ["胎内", "胎內"], "Tateyama Sanroku": ["立山山麓", "立山山麓"], Tazawako: ["たざわ湖", "田澤湖"], Togakushi: ["戸隠", "戶隱"], "Togari Onsen": ["戸狩温泉", "戶狩溫泉"], Tomamu: ["トマム", "Tomamu 星野"], "Kazawa Snow Area": ["鹿沢スノーエリア", "鹿澤 Snow Area"],
  "Manza Onsen": ["万座温泉", "萬座溫泉"], "Palcall Tsumagoi": ["パルコール嬬恋", "Palcall 嬬戀"], "Yabuhara Kogen": ["やぶはら高原", "藪原高原"], "GALA Yuzawa": ["ガーラ湯沢", "GALA 湯澤"], "Ishiuchi Maruyama": ["石打丸山", "石打丸山"], Iwappara: ["岩原", "岩原"],
  Kagura: ["かぐら", "神樂"], Kandatsu: ["神立", "神立"], Naeba: ["苗場", "苗場"], "Yuzawa Nakazato": ["湯沢中里", "湯澤中里"], "Yuzawa Park": ["湯沢パーク", "湯澤 Park"], "Zao Onsen": ["蔵王温泉", "藏王溫泉"],
};
/** The parts of a mountain that most resorts name, remarks on lifts, and the weather stations. A resort's own words come before these. */
const COMMON = {
  "gondola base": ["ゴンドラ山麓駅", "箱型纜車山麓站"], "gondola middle station": ["ゴンドラ中間駅", "箱型纜車中間站"], "gondola top": ["ゴンドラ山頂駅", "箱型纜車山頂站"], "quad base": ["クワッド乗り場", "四人吊椅起點"], "quad top": ["クワッド降り場", "四人吊椅終點"],
  "{lift} base": ["{lift}乗り場", "{lift}起點"], "{lift} top": ["{lift}降り場", "{lift}終點"], "{place} (Gondola Top)": ["{place}（ゴンドラ山頂駅）", "{place}（箱型纜車山頂站）"], Summit: ["山頂", "山頂"],
  "Its status is only on the resort’s own page": ["運行状況はスキー場のページだけにあります", "狀態只列在滑雪場自己的頁面"], "The resort says that it doesn’t run this winter": ["スキー場によると今季は運休です", "滑雪場表示本季不營運"],
  "Hakuba village": ["白馬村", "白馬村"], Omachi: ["大町市", "大町市"], Kusatsu: ["草津町", "草津町"], Shinano: ["信濃町", "信濃町"], Tarumoto: ["樽本", "樽本"], village: ["村", "村裡"], town: ["町", "鎮上"], city: ["市街地", "市區"],
};

const own = (list, name, to) => (Object.hasOwn(list, name) ? list[name][PLACE[to]] : undefined);
/** A place like "Hakuba, Nagano, Japan" with its parts in a language, still in that order. */
const placeIn = (place, to) => place.split(", ").map((part, i, all) => own(i || all.length < 3 ? REGIONS : TOWNS, part, to) ?? part).join(", ");
/** The same in the order of the language: Japanese and Chinese go from large to small. */
export const placeWords = (place, to = lang) => (to === "en" ? place : place.split(", ").filter((part, i, all) => all.length === 1 || part !== REGIONS.Japan[0]).reverse().join(""));

/** A name of a resort in a language: from the resort's own words, then from those here. "Alpen quad top" is put together when only "Alpen quad" is known. */
function find(words, text, to) {
  const known = own(words, text, to) ?? own(SOON, text, to) ?? own(COMMON, text, to);
  if (known != null) return known;
  const [, lift, end] = /^(.+) (base|top)$/.exec(text) ?? [], [, place] = /^(.+) \(Gondola Top\)$/.exec(text) ?? [];
  if (lift && own(words, lift, to)) return own(COMMON, `{lift} ${end}`, to).replace("{lift}", own(words, lift, to));
  if (place && own(words, place, to)) return own(COMMON, "{place} (Gondola Top)", to).replace("{place}", own(words, place, to));
}
function say(words, text, to) {
  if (to === "en" || !text) return text;
  const known = find(words, text, to);
  if (known == null) console.warn(`Not translated: ${text}`);
  return known ?? text;
}
/** The names and remarks of a resort that have no translation yet, for tools/checklist.mjs. It takes the resort with its English names. */
export const untranslated = ({ words = {}, name, bands = [], streams = [], lifts, station, gauge }) => [...new Set([name, ...bands.flatMap((b) => [b.name, b.lift, b.known]), ...streams.map((s) => s.name), ...(lifts?.list ?? []).flatMap((l) => [l.name, l.without?.comment]), station?.name, station?.word, gauge?.name])]
  .filter((text) => text && Object.keys(PLACE).some((to) => find(words, text, to) == null));
/** Every name of a resort or area, for the search: one can type any of them, whatever the language of the page. */
const otherNames = (name, list) => [name, ...(Object.hasOwn(list, name) ? list[name] : [])].join(" ");
export const areaIn = (area, to = lang) => own(AREAS, area, to) ?? area;
export const areaNames = (area) => otherNames(area, AREAS);

/**
 * A resort with all its names in a language. `key` keeps its English name, which never changes, for what the browser remembers. `also` holds the names that the search knows besides `name` and `place`.
 */
export function named(resort, to = lang) {
  const { words = {}, name, place, area } = resort, it = (text) => say(words, text, to);
  const made = { ...resort, key: name, also: [resort.also, ...(Object.hasOwn(words, name) ? words[name] : Object.hasOwn(SOON, name) ? SOON[name] : [])].filter(Boolean).join(" ") };
  if (to === "en") return made;
  return {
    ...made, name: it(name), place: placeIn(place, to), area: areaIn(area, to), also: `${made.also} ${name} ${place}`,
    ...(resort.bands && { bands: resort.bands.map((b) => ({ ...b, name: it(b.name), ...(b.lift && { lift: it(b.lift) }), ...(b.known && { known: it(b.known) }) })) }),
    ...(resort.streams && { streams: resort.streams.map((s) => ({ ...s, name: it(s.name) })) }),
    ...(resort.lifts && { lifts: { ...resort.lifts, list: resort.lifts.list.map((l) => ({ ...l, parts: l.parts ?? [l.name], name: it(l.name), ...(l.without && { without: { ...l.without, comment: it(l.without.comment) } }) })) } }), // the 3D model knows them by their English names
    ...(resort.station && { station: { ...resort.station, name: it(resort.station.name), word: it(resort.station.word) } }),
    ...(resort.gauge && { gauge: { ...resort.gauge, name: it(resort.gauge.name) } }),
  };
}
