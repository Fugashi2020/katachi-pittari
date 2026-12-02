/* ぱっぱっカード（フラッシュカード・1歳半〜）
   えが 1まいずつ つぎつぎに でて、なまえを よみあげる。
   こどもは さわらなくて いい。「みる・きく」だけの あそび。

   ほかの 9ほんは ぜんぶ「えらぶ・うごかす」あそびだが、これだけは
   うけみの インプット。ことばは「はなす」より さきに「きいて わかる」が
   そだつので、この じきに いちばん ふえるのは この かたちの あそび。

   ＜きめごと＞
   ・くみ（デッキ）たんいで ながす … どうぶつ / のりもの / おうちの もの /
     かたち / かず の 5くみ。1くみ ながれたら かみふぶきが でて つぎの くみへ。
     おなじ くみは つづけて でない
   ・レベル＝はやさ … レベル1で 1まい 2.2びょう、レベル5で 0.85びょう
   ・よみあげが とぎれない … なまえが ながい カードは そのぶん ながく だす。
     「ゴミしゅうしゅうしゃ」が「ゴミしゅう」で きれては いみが ない
   ・さわると もういちど よむ … タップで その カードを もういちど よみあげ、
     ながれが とまる。4びょう さわらなければ かってに すすむので、
     とまったままに ならない
   ・はやさは 1びょうに 1まい ほど。ひかりの 点滅には ならない おそさで、
     はいけいも かえない（ちいさい子の めに つよい 点滅を あてない） */
(function(){
"use strict";

/* 1まいを だす ながさ（びょう）。レベルが あがるほど はやい */
var SPEED = { 1:2.2, 2:1.8, 3:1.4, 4:1.1, 5:0.85 };

var NUM = ["いち","に","さん","よん","ご"];

/* ドッツ（かずの カード）。かずは ならべかたで おぼえるので、
   さいころの めと おなじ ならびに する */
var DOT_POS = [
  [],
  [[50,50]],
  [[30,50],[70,50]],
  [[50,27],[29,65],[71,65]],
  [[31,31],[69,31],[31,69],[69,69]],
  [[29,29],[71,29],[50,50],[29,71],[71,71]]
];

var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="s" points="50,3 61.8,33.8 94.7,35.5 69,56.2 77.6,88 50,70 22.4,88 31,56.2 5.3,35.5 38.2,33.8"/></svg>';

var elCard, elArt, elName, elDeck, elStars, starEls;
var deck = null, cards = [], idx = -1, lastDeckId = null;
var timers = [];

function later(fn, ms){ var id = setTimeout(fn, ms); timers.push(id); return id; }
function clearTimers(){ timers.forEach(clearTimeout); timers = []; }

/* ===== カードの もと ===== */

function artCards(){
  return KP.artOf.apply(null, arguments).map(function(a){
    return { name:a.name, svg:a.svg };
  });
}

function shapeCards(){
  return KP.SHAPE_KEYS.map(function(k, i){
    return {
      name: KP.SHAPES[k].name,
      svg: '<g fill="' + KP.SHAPE_COLORS[i % KP.SHAPE_COLORS.length] + '">' + KP.SHAPES[k].svg + '</g>'
    };
  });
}

function dotCards(){
  return [1,2,3,4,5].map(function(n){
    var svg = "";
    DOT_POS[n].forEach(function(p){
      svg += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="12" fill="#e8453c"/>';
    });
    return { name: NUM[n-1], svg: svg };
  });
}

function allDecks(){
  return [
    { id:"animal",  title:"どうぶつ",      items: artCards("animal") },
    { id:"vehicle", title:"のりもの",      items: artCards("vehicle") },
    { id:"home",    title:"おうちの もの", items: artCards("food","thing") },
    { id:"shape",   title:"かたち",        items: shapeCards() },
    { id:"number",  title:"かず",          items: dotCards() }
  ];
}

/* ===== ほし（その くみの すすみぐあい） ===== */

function buildStars(n){
  var html = "";
  for(var i=0;i<n;i++){ html += STAR_SVG; }
  elStars.innerHTML = html;
  starEls = elStars.querySelectorAll(".s");
}
function drawStars(done){
  for(var i=0;i<starEls.length;i++){
    if(i < done){ starEls[i].classList.add("on"); }
    else{ starEls[i].classList.remove("on"); }
  }
}

/* ===== 1まいを だす ながさ ===== */

function duration(card){
  var lv = KP.S.level | 0;
  if(lv < 1){ lv = 1; }
  if(lv > 5){ lv = 5; }
  var sec = SPEED[lv];
  /* よみあげが とちゅうで きれると、なまえを おぼえる あそびに ならない。
     なまえが ながい カードは、よみおわる ぶんだけ ながく だす */
  if(KP.S.speak){
    var need = card.name.length * 0.22 + 0.55;
    if(need > sec){ sec = need; }
  }
  return sec * 1000;
}

/* ===== ながれ ===== */

function startDeck(){
  clearTimers();

  var pool = allDecks().filter(function(d){ return d.id !== lastDeckId; });
  deck = KP.pick(pool);
  lastDeckId = deck.id;
  cards = KP.shuffle(deck.items);
  idx = -1;

  buildStars(cards.length);
  drawStars(0);
  elDeck.textContent = deck.title;
  elArt.innerHTML = "";
  elName.textContent = "";
  KP.say(deck.title + "の カード");
  later(next, 1200);
}

function render(c){
  elArt.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + c.svg + '</svg>';
  elName.textContent = c.name;
  elCard.setAttribute("aria-label", c.name);
  /* まえの カードの アニメーションを いったん けしてから かけなおす */
  elCard.classList.remove("pop", "hold");
  void elCard.offsetWidth;
  elCard.classList.add("pop");
}

function next(){
  clearTimers();
  idx++;
  if(idx >= cards.length){ finale(); return; }

  var c = cards[idx];
  render(c);
  drawStars(idx + 1);
  /* カードが きりかわる あいず。よみあげと かさなるので ちいさく */
  KP.tone(780, 0, 0.09, "sine", 0.1);
  KP.say(c.name);
  later(next, duration(c));
}

/* さわると、いまの カードを もういちど よむ（ながれは いったん とまる）。
   4びょう さわらなければ かってに すすむので、とまったままに ならない */
function tap(){
  if(idx < 0 || idx >= cards.length) return;
  clearTimers();
  elCard.classList.add("hold");
  KP.say(cards[idx].name);
  later(resume, 4000);
}
function resume(){
  elCard.classList.remove("hold");
  next();
}

function finale(){
  drawStars(cards.length);
  KP.cheer("できたね！");
  KP.snd.tada();
  KP.say("よく できました");
  KP.confetti();
  KP.count("flash");
  later(startDeck, 2100);
}

KP.register("flash", {
  start: function(){
    elCard  = document.getElementById("f-card");
    elArt   = document.getElementById("f-art");
    elName  = document.getElementById("f-name");
    elDeck  = document.getElementById("f-deck");
    elStars = document.getElementById("f-stars");

    if(!elCard.getAttribute("data-bound")){
      elCard.addEventListener("click", tap);
      elCard.setAttribute("data-bound", "1");
    }

    lastDeckId = null;
    startDeck();
  },
  stop: function(){
    clearTimers();
    idx = -1;
  },
  restart: function(){
    startDeck();
  },
  /* おうちのかたメニューの レベル欄に だす せつめい */
  levelHint: function(lv){
    return "1まい やく " + (SPEED[lv] || SPEED[1]).toFixed(1) + "びょう";
  }
});
})();
