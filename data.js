// 流星群よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国立天文台「主な流星群」・国立天文台のペルセウス座流星群（2024年）とふたご座流星群（2023年）の解説資料・
// NASA「Quadrantids」に書いてあることだけ（2026-12-04 に読んだ。要点は共有フォルダ games/ryusei-research.md）。
// その年の極大の時刻・月明かりの条件・見える数の予想は古くなるので出さない。星座・太陽系くらべ・月の形よみとは重ねない。
// 1問は、手がかり（時期・放射点と名前・もとの天体・特徴）から流星群の名前（6つ）を選ぶ（正解したら2段目「もとになる天体は？」）か、
// 流星・流星群の決まりの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    shuyo: ["国立天文台「主な流星群」", "https://www.nao.ac.jp/astro/basic/major-meteor-shower.html"],
    per: ["国立天文台「2024年 ペルセウス座流星群 解説資料」", "https://www.nao.ac.jp/contents/astro/sky/2024/08/perseids-factsheet.pdf"],
    gem: ["国立天文台「2023年 ふたご座流星群 解説資料」", "https://www.nao.ac.jp/contents/astro/sky/2023/12/geminids-factsheet.pdf"],
    nasa: ["NASA「Quadrantids」", "https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/"],
  };

  // 1段目の答えになる流星群（6つ）
  const TERMS = ["しぶんぎ座流星群", "4月こと座流星群", "みずがめ座η流星群", "ペルセウス座流星群", "オリオン座流星群", "ふたご座流星群"];
  // まぎらわしい相手（むずかしいは必ず選び肢に入れる）
  const PAIR = { 0: 5, 1: 2, 2: 4, 3: 5, 4: 2, 5: 3 };

  // 2段目「もとになる天体は？」の4つ。名前と sub に1段目の答えの言葉を書かない
  const GROUPS = {
    halley: { name: "ハレー彗星", sub: "彗星" },
    swift: { name: "スイフト・タットル彗星", sub: "彗星・約130年で太陽を1周" },
    thatcher: { name: "サッチャー彗星", sub: "彗星" },
    shoka: { name: "小惑星（フェートン・2003 EH1）", sub: "彗星ではなく小惑星" },
  };
  const GRP_WHY = {
    halley: "みずがめ座η流星群とオリオン座流星群の母天体は、どちらもハレー彗星です（国立天文台「主な流星群」）。",
    swift: "ペルセウス座流星群の母天体はスイフト・タットル彗星で、約130年かけて太陽の周りを回ります（国立天文台）。",
    thatcher: "4月こと座流星群の母天体は、サッチャー彗星です（国立天文台「主な流星群」）。",
    shoka: "ふたご座流星群の母天体は小惑星フェートン（国立天文台）、しぶんぎ座流星群のもとは小惑星2003 EH1です（NASA）。",
  };
  // 2段目のわけの出典（1段目の出典に足して出す。CodeRabbit ryusei-yomi #1）
  const GSRC = { halley: ["shuyo"], swift: ["per"], thatcher: ["shuyo"], shoka: ["gem", "nasa"] };
  const GK = Object.keys(GROUPS);
  const GOF = { 0: "shoka", 1: "thatcher", 2: "halley", 3: "swift", 4: "halley", 5: "shoka" };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // 数の選び肢は、2026-12-24 以降の日と練習だけ「正解より小さい選び肢の数」をどれも同じ割合にする（正解がいつも大きさの真ん中、をなくす。過去の日の問題は変えない）
  let FRESH = false;
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return ms && ms.length === 1 ? parseFloat(ms[0]) * (ms[0].endsWith("万") ? 1e4 : 1) : NaN; };
  function wrongOf(R, ans, ws, n) {
    const u = [...new Set(ws)].filter((x) => x !== ans), byNum = new Map(u.map((x) => [numOf(x), x]));
    if (!FRESH || typeof ans !== "string" || !Number.isFinite(numOf(ans)) || byNum.has(NaN) || byNum.size !== u.length || byNum.size < n || byNum.has(numOf(ans))) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), [...byNum.keys()], n).map((v) => byNum.get(v));
  }
  const MEDIA = { jiki: "時期", hoshaten: "放射点・名前", bo: "もとの天体", tokucho: "特徴", fact: "流星・流星群の決まり" };

  // 言葉の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手（PAIR）を必ず入れる
  function distract(R, a, lv) {
    const all = TERMS.map((_, i) => i).filter((i) => i !== a);
    if (lv === 0) return pickN(R, all, 2);
    if (lv === 2) { const p = PAIR[a]; return [p, ...pickN(R, all.filter((i) => i !== p), 2)]; }
    return pickN(R, all, 3);
  }
  // 言葉を選ぶ問題。st：答えの番号（TERMS）、sit：問いの言い方、col：MEDIA の名前
  function act(st, sit, col) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = distract(R, st, lv);
      return { type: "act", media: MEDIA[col], q: sit[si], opts: shuffle(R, [st, ...ds]).map((i) => TERMS[i]), ans: TERMS[st], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // A：流星群の名前を答える問題。src：出典の名前。two：2段目（もとになる天体は？）を出すか。手がかりがもとの天体を言ってしまう問題は出さない
  const A = (id, lv, st, col, src, name, look, key, why, sit, two = true) =>
    ({ id, lv, a: st, ans: TERMS[st], grp: two ? GOF[st] : null, col, name, look, key, why, src, make: act(st, sit, col) });
  const Q = (c) => [`${c}。これは？`, `「${c}」。どれ？`, `${c}。当てはまるのは？`, `${c}。何という？`];

  // 決まりの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方、s：出典
  // more：数の選び肢で、正解が大きさの真ん中ばかりにならないよう足した候補（2026-12-24 以降の日と練習だけ使う。過去の日の問題は変えない）
  function fact(sit, ans, ws, more = []) {
    return (R, lv) => {
      const all = FRESH ? ws.concat(more) : ws, si = ri(R, 0, sit.length - 1), ds = wrongOf(R, ans, all, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.fact, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => all.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, s, name, look, key, why, sit, ans, ws, more) => ({ id, lv, a: -1, ans, grp: null, col: "fact", name, look, key, why, src: [s], make: fact(sit, ans, ws, more) });
  const SN = "国立天文台「主な流星群」では、", PN = "国立天文台の解説資料では、", NN = "NASA のページでは、";

  const KINDS = [
    // ---- やさしい ----
    A("pe1", 0, 3, "jiki", ["per"], "8月12〜14日頃：ペルセウス座流星群", "夏休みのころです。", "ペルセウス座流星群は、毎年8月12日から14日頃に多くの流星が見られます。",
      PN + "ペルセウス座流星群は、毎年8月12日から14日頃に多くの流星が見られる流星群としています。", Q("毎年8月12日から14日頃に、多くの流星が見られる")),
    A("ge1", 0, 5, "jiki", ["gem"], "12月14〜15日頃：ふたご座流星群", "年の終わりの冬です。", "ふたご座流星群は、毎年12月14日から15日頃に多くの流星が見られます。",
      PN + "ふたご座流星群は、毎年12月14日から15日頃に多くの流星が見られる流星群としています。", Q("毎年12月14日から15日頃に、多くの流星が見られる")),
    A("sh1", 0, 0, "tokucho", ["shuyo"], "1年の最初：しぶんぎ座流星群", "お正月のころです。", "しぶんぎ座流星群は、1年の最初を飾る流星群です。極大は1月4日頃です。",
      SN + "しぶんぎ座流星群を、1年の最初を飾る流星群としています。", Q("1年の最初を飾る流星群")),
    A("ge2", 0, 5, "hoshaten", ["gem"], "放射点がふたご座：ふたご座流星群", "流星群の名前は、放射点のある星座からです。", "放射点がふたご座にあるので、ふたご座流星群という名前です。",
      PN + "放射点がふたご座にあることから、ふたご座流星群という名称になったとしています。", Q("放射点がふたご座にある")),
    A("pe2", 0, 3, "hoshaten", ["per"], "放射点がペルセウス座付近：ペルセウス座流星群", "流星群の名前は、放射点のある星座からです。", "放射点がペルセウス座付近にあるので、ペルセウス座流星群という名前です。",
      PN + "放射点がペルセウス座付近にあることから、ペルセウス座流星群という名称になったとしています。", Q("放射点がペルセウス座付近にある")),
    A("ly1", 0, 1, "hoshaten", ["shuyo"], "4月・こと座：4月こと座流星群", "春の流星群です。", "4月こと座流星群は、こと座に放射点があり、極大は4月22日頃です。",
      SN + "4月こと座流星群の極大を4月22日頃とし、こと座にある放射点にふれています。", Q("極大が4月22日頃で、放射点がこと座にある")),
    // ---- ふつう ----
    A("sh2", 1, 0, "jiki", ["shuyo"], "12月28日〜1月12日：しぶんぎ座流星群", "年をまたいで流れます。", "しぶんぎ座流星群の出現期間は12月28日から1月12日、極大は1月4日頃です。",
      SN + "しぶんぎ座流星群の出現期間を12月28日から1月12日、極大を1月4日頃としています。", Q("出現期間が12月28日から1月12日で、極大は1月4日頃")),
    A("et1", 1, 2, "jiki", ["shuyo"], "5月6日頃：みずがめ座η流星群", "春の大型連休のころです。", "みずがめ座η流星群の出現期間は4月19日から5月28日、極大は5月6日頃です。",
      SN + "みずがめ座η（エータ）流星群の出現期間を4月19日から5月28日、極大を5月6日頃としています。", Q("出現期間が4月19日から5月28日で、極大は5月6日頃")),
    A("or1", 1, 4, "jiki", ["shuyo"], "10月21日頃：オリオン座流星群", "秋の流星群です。", "オリオン座流星群の出現期間は10月2日から11月7日、極大は10月21日頃です。",
      SN + "オリオン座流星群の出現期間を10月2日から11月7日、極大を10月21日頃としています。", Q("出現期間が10月2日から11月7日で、極大は10月21日頃")),
    A("pe3", 1, 3, "bo", ["per"], "スイフト・タットル彗星：ペルセウス座流星群", "8月の流星群です。", "ペルセウス座流星群の母天体は、スイフト・タットル彗星です。",
      PN + "ペルセウス座流星群の母天体を、スイフト・タットル彗星（109P/Swift-Tuttle）としています。", Q("母天体がスイフト・タットル彗星"), false),
    A("ge3", 1, 5, "bo", ["gem"], "小惑星フェートン：ふたご座流星群", "12月の流星群です。", "ふたご座流星群の母天体は、小惑星フェートンです。",
      PN + "ふたご座流星群の母天体を、小惑星フェートン（3200 Phaethon）としています。", Q("母天体が小惑星フェートン"), false),
    A("ly2", 1, 1, "bo", ["shuyo"], "サッチャー彗星：4月こと座流星群", "4月の流星群です。", "4月こと座流星群の母天体は、サッチャー彗星です。",
      SN + "4月こと座流星群の母天体を、サッチャー彗星（C/1861 G1）としています。", Q("母天体がサッチャー彗星"), false),
    F("sandai", 1, "shuyo", "三大流星群", "毎年ほぼ安定して多く流れる3つです。", "しぶんぎ座・ペルセウス座・ふたご座の3つを、三大流星群と呼びます。",
      SN + "毎年ほぼ安定して多くの流星が出現する、しぶんぎ座・ペルセウス座・ふたご座の流星群を三大流星群と呼ぶとしています。",
      ["「三大流星群」に入るのは、どれ？", "次のうち、三大流星群のひとつは？", "三大流星群に数えられるのは？"], "ふたご座流星群", ["オリオン座流星群", "しし座流星群", "4月こと座流星群", "みずがめ座η流星群", "おうし座南流星群"]),
    F("chiri", 1, "gem", "流星のもとはチリ", "とても小さな粒です。", "流星は、宇宙のチリの粒が大気に飛び込み、光を放つ現象です。",
      PN + "直径1ミリメートルから数センチメートル程度のチリの粒が大気に飛び込み、光を放つ現象を流星としています。",
      ["流星は、宇宙空間の何が大気に飛び込んで光る？", "流星のもとになるのは？", "流れ星として光るのは、何が大気に入ったもの？"], "チリ（塵）の粒", ["遠くの恒星", "雲の水滴", "雷の光", "人工の明かり", "月の光"], ["大気中の水蒸気のかたまり","地球から出た火山の灰のすべて","太陽から飛んでくる光の粒"]),
    F("hoshaten", 1, "per", "放射点には何も無い", "考えの上の点です。", "放射点は概念上のもので、その位置に何かが見えるわけではありません。",
      PN + "放射点は概念上のものなので、目で見てその位置に何かが見えるわけではないとしています。",
      ["放射点の位置には、何が見える？", "流星群の放射点を見ると、そこには？", "放射点に目を向けると、何がある？"], "何も見えない（考えの上の点）", ["明るい星が1つ", "母天体の彗星", "赤く光る点", "月"], ["その流星群の母天体がはっきり見える","いちばん明るい星が1つ光っている","赤くぼんやり光る小さな点が見える"]),
    F("jikan", 1, "gem", "深夜から未明が見ごろ", "放射点が高くなるころです。", "放射点の高度が高くなる深夜から未明に、流星が多く見られます。",
      PN + "ふたご座流星群は、放射点の高度が高くなる深夜から未明の時間帯に流星が多く見られるとしています。",
      ["ふたご座流星群が多く見られるのは、一夜のうちいつ？", "ふたご座流星群の見ごろの時間帯は？", "一晩のうち、ふたご座流星群がよく流れるのは？"], "深夜から未明", ["日の入りの直後", "夕方の早い時間", "正午ごろ", "朝の9時ごろ"]),
    // ---- むずかしい ----
    A("sh3", 2, 0, "hoshaten", ["nasa"], "今はない星座の名前：しぶんぎ座流星群", "名前は、昔の観測の道具からです。", "名前は、今は使われていない星座 Quadrans Muralis（壁面四分儀座）から。放射点はうしかい座です。",
      NN + "名前は今は認められていない星座 Quadrans Muralis から来ていて、放射点はうしかい座としています。", Q("名前が今は使われていない星座から来ていて、放射点はうしかい座")),
    A("sh4", 2, 0, "bo", ["nasa"], "小惑星2003 EH1：しぶんぎ座流星群", "1月の流星群です。", "しぶんぎ座流星群のもとは、彗星ではなく小惑星2003 EH1です。",
      NN + "多くの流星群は彗星から生まれるが、この流星群は小惑星2003 EH1から生まれるとしています。", Q("多くの流星群とちがい、もとが小惑星2003 EH1"), false),
    A("sh5", 2, 0, "tokucho", ["shuyo", "nasa"], "極大が短く、ムラがある：しぶんぎ座流星群", "1月の三大流星群です。", "しぶんぎ座流星群は、極大が数時間と短く、出現数は年によってかなりムラがあります。",
      SN + "出現数は年によってかなりムラがあるとし、NASA は極大が数時間だけとしています。", Q("三大流星群のひとつだが、極大は数時間と短く、出現数は年によってかなりムラがある")),
    A("et2", 2, 2, "bo", ["shuyo"], "ハレー彗星・5月：みずがめ座η流星群", "春の流星群です。", "みずがめ座η流星群とオリオン座流星群の母天体は、どちらもハレー彗星です。",
      SN + "みずがめ座η流星群の母天体をハレー彗星とし、極大を5月6日頃としています。", Q("母天体がハレー彗星で、極大は5月6日頃"), false),
    A("or2", 2, 4, "bo", ["shuyo"], "ハレー彗星・10月：オリオン座流星群", "秋の流星群です。", "みずがめ座η流星群とオリオン座流星群の母天体は、どちらもハレー彗星です。",
      SN + "オリオン座流星群の母天体をハレー彗星とし、極大を10月21日頃としています。", Q("母天体がハレー彗星で、極大は10月21日頃"), false),
    A("et3", 2, 2, "tokucho", ["per"], "南半球で多い：みずがめ座η流星群", "5月の流星群です。", "北半球の中・高緯度では見にくく、南半球では多く見られることがあります。",
      PN + "放射点の位置の関係で北半球の中・高緯度に適さないが、南半球ではペルセウス座流星群に匹敵する数が見られることがあるとしています。", Q("北半球の中・高緯度では見にくいが、南半球ではとても多く流れることがある")),
    A("ge4", 2, 5, "tokucho", ["shuyo"], "毎年ほぼ一定で年間最大：ふたご座流星群", "12月の流星群です。", "毎年ほぼ一定して多くの流星が見られ、年間最大の流星群と言えます。",
      SN + "毎年ほぼ一定して多くの流星が見られる点で、ふたご座流星群を年間最大の流星群と言えるとしています。", Q("毎年ほぼ一定して多くの流星が見られ、年間最大と言える")),
    F("shuki", 2, "per", "約130年で太陽を1周", "人の一生より長いです。", "スイフト・タットル彗星は、約130年かけて太陽の周りを回ります。",
      PN + "ペルセウス座流星群の母天体スイフト・タットル彗星は、約130年かけて太陽の周りを回るとしています。",
      ["スイフト・タットル彗星は、およそ何年で太陽を1周する？", "ペルセウス座流星群の母天体が太陽を回る周期は？", "スイフト・タットル彗星の公転周期は、およそ？"], "約130年", ["約1年", "約5.5年", "約30年", "約1000年"]),
    F("zhr", 2, "shuyo", "ZHR がいちばん多い流星群", "年間最大と言われます。", "極大時の ZHR は、ふたご座150・ペルセウス座100・しぶんぎ座80です。",
      SN + "極大時の ZHR を、ふたご座流星群150・ペルセウス座流星群100・しぶんぎ座流星群80としています。",
      ["極大時の ZHR（理想の条件での1時間の流星数）がいちばん多いのは？", "主な流星群で、極大時の ZHR が最も大きいのは？", "ZHR の表で、いちばん数が大きい流星群は？"], "ふたご座流星群", ["ペルセウス座流星群", "しぶんぎ座流星群", "オリオン座流星群", "みずがめ座η流星群"]),
    F("nenkan", 2, "per", "流星群は1年に100個以上", "小さなものも数えます。", "小規模なものまで含めると、流星群は年間で100個以上が確認されています。",
      PN + "小規模なものまで含めると、流星群は年間で100個以上が確認されているとしています。",
      ["小さなものまで含めると、流星群は1年に何個ほど確認されている？", "確認されている流星群の数は、年間でどれくらい？", "流星群は、小規模なものも入れると年にいくつ？"], "100個以上", ["3個", "10個ほど", "30個ほど", "1万個以上"]),
    F("shikumi", 2, "per", "チリの通り道と交わる", "母天体の軌道に沿ってチリが並びます。", "母天体が出したチリは軌道に沿って広がり、地球の軌道と交わると流星群になります。",
      PN + "母天体から放出されたチリの集団が軌道に沿って分布し、地球の軌道と交差すると流星群になるとしています。",
      ["流星群が起こるのは、地球がどうなるとき？", "流星群になるのは、地球が何と交わるとき？", "毎年同じころに流星群が見られるわけは？"], "母天体のチリの通り道と交わるとき", ["月の影に入るとき", "太陽にいちばん近づくとき", "彗星が地球にぶつかるとき", "星座が真上に来るとき"], ["月が地球と太陽のあいだに入って影を作るとき","太陽の黒点がふだんより増えて強い風がふくとき","地球が太陽からいちばん遠い場所を通るとき"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "pe1|2026-12-04:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    FRESH = freshTag(tag, "2026-12-24");
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: [...new Set([...k.src, ...(k.grp ? GSRC[k.grp] : [])])].map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const RSY = { KINDS, BY, GROUPS, GRP_WHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, PAIR, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = RSY; else root.RSY = RSY;
})(typeof self !== "undefined" ? self : this);
