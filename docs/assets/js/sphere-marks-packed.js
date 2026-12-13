/*
 * The marks feed's packed transport: the client decoder
 * (Dec 12, 2026, the outside shaping, Workstream 2).
 *
 * The standing companion to the sphere-marks function's
 * packed GET form (?format=packed). The function serves the
 * marks feed in the tiny-mark language, in the bench's
 * lawful shape (the bench proof of Dec 12, 2026, Load 2):
 * the prose rides the prose stream (topic as the title
 * stream, words as the body stream, judged canonically like
 * all library prose), and the reference line (day, colour,
 * and for the keeper the image) rides a data record's D:
 * block, carried whole and byte-exact. This module decodes
 * that form back to the standing feed shape:
 *
 *   house:  { writtenAt, marks: [{ day, topic, color }] }
 *   keeper: { writtenAt, marks: [{ day, topic, words,
 *             image, color }] }
 *
 * THE FORM AS SHIPPED is the tiny TEXT form, not the TMPK
 * binary pack; see the function's own lib module for the
 * reasoning, which is the same on both ends. The refusal
 * law stands whole: the dictionary stamp is re-derived
 * from the tables this module carries (a pure MD5 stands
 * below for exactly that), the framing header's stamp must
 * match it, every record's stamp must match it, and the
 * header's CRC-32 check of the store text must hold. Any
 * mismatch, any tamper, any malformed record refuses the
 * WHOLE feed: decodePacked throws, and nothing partial is
 * ever returned.
 *
 * This module stands alone. It is NOT wired into the Sphere
 * page: that wiring is R1.7-gated and waits for its own
 * word. Nothing here fetches anything.
 *
 * The dictionary tables are struck from the office's
 * tinymark_dict.json (stamp aab97673); the codec is a
 * line-for-line port of the office's tinymarks.py, proven
 * byte-identical against the Python on the standing
 * fixtures by the battery.
 */
(function (global) {
  "use strict";

function tinymarkMd5Hex(text) {
  /* MD5 (RFC 1321) over the UTF-8 bytes of the text, written
   * for this module so the dictionary stamp can be re-derived
   * and checked anywhere, with no platform crypto at hand.
   * The K table is computed from the sine law the RFC itself
   * specifies, so no constant in it is transcribed. */
  "use strict";
  var S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  var K = [];
  for (var i = 0; i < 64; i++) {
    K.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296));
  }
  var bytes = Array.from(new TextEncoder().encode(text));
  var bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  var lo = bitLen >>> 0;
  var hi = Math.floor(bitLen / 4294967296) >>> 0;
  for (var b = 0; b < 4; b++) bytes.push((lo >>> (8 * b)) & 0xff);
  for (var c = 0; c < 4; c++) bytes.push((hi >>> (8 * c)) & 0xff);
  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  function rotl(x, n) { return (x << n) | (x >>> (32 - n)); }
  for (var off = 0; off < bytes.length; off += 64) {
    var M = [];
    for (var w = 0; w < 16; w++) {
      M.push(bytes[off + 4 * w] | (bytes[off + 4 * w + 1] << 8) |
        (bytes[off + 4 * w + 2] << 16) | (bytes[off + 4 * w + 3] << 24));
    }
    var A = a0, B = b0, C = c0, D = d0;
    for (var r = 0; r < 64; r++) {
      var F, g;
      if (r < 16) { F = (B & C) | (~B & D); g = r; }
      else if (r < 32) { F = (D & B) | (~D & C); g = (5 * r + 1) % 16; }
      else if (r < 48) { F = B ^ C ^ D; g = (3 * r + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * r) % 16; }
      var tmp = D;
      D = C;
      C = B;
      B = (B + rotl((A + F + K[r] + M[g]) | 0, S[r])) | 0;
      A = tmp;
    }
    a0 = (a0 + A) | 0;
    b0 = (b0 + B) | 0;
    c0 = (c0 + C) | 0;
    d0 = (d0 + D) | 0;
  }
  function wordHex(x) {
    var out = "";
    for (var q = 0; q < 4; q++) {
      out += ((x >>> (8 * q)) & 0xff).toString(16).padStart(2, "0");
    }
    return out;
  }
  return wordHex(a0) + wordHex(b0) + wordHex(c0) + wordHex(d0);
}


  var TABLES = {"atoms":{"the":"a","a":"c","of":"f","in":"l","to":"m","for":"n","it":"C","by":"D","with":"E","on":"F","or":"I","from":"J","that":"L","as":"Q","his":"R","my":"S","are":"T","your":"U","at":"V","he":"W","public":"X","will":"Y","its":"Z"},"molecules":{"be":"0a","own":"0b","who":"0c","me":"0d","they":"0e","god":"0f","h":"0g","strong's":"0h","an":"0i","domain":"0j","them":"0k","their":"0l","standard":"0m","words":"0n","bible":"0o","first":"0p","no":"0q","day":"0r","psalm":"0s","english":"0t","about":"0u","world":"0v","so":"0w","hebrew":"0x","out":"0y","was":"0z","him":"0A","when":"0B","every":"0C","word":"0D","against":"0E","can":"0F","up":"0G","but":"0H","verified":"0I","run":"0J","x":"0K","our":"0L","into":"0M","if":"0N","only":"0O","two":"0P","which":"0Q","house":"0R","name":"0S","let":"0T","what":"0U","shall":"0V","where":"0W","number":"0X","summary":"0Y","than":"0Z","water":"00","numbers":"01","old":"02","tradition":"03","n":"04","each":"05","earth":"06","like":"07","book":"08","three":"09","org":"1a","s":"1b","whole":"1c","those":"1d","work":"1e","after":"1f","year":"1g","there":"1h","also":"1i","down":"1j","over":"1k","keep":"1l","jewish":"1m","heart":"1n","her":"1o","people":"1p","set":"1q","then":"1r","christian":"1s","life":"1t","hand":"1u","may":"1v","complete":"1w","how":"1x","exhaustive":"1y","through":"1z","language":"1A","praise":"1B","concordance":"1C","section":"1D","any":"1E","under":"1F","testament":"1G","made":"1H","published":"1I","turn":"1J","good":"1K","listings":"1L","years":"1M","use":"1N","away":"1O","back":"1P","holds":"1Q","text":"1R","dec":"1S","form":"1T","soul":"1U","c":"1V","make":"1W","safety":"1X","days":"1Y","see":"1Z","way":"10","written":"11","full":"12","great":"13","man":"14","give":"15","t":"16","per":"17","us":"18","children":"19","why":"2a","call":"2b","line":"2c","rule":"2d","light":"2e","forever":"2f","f":"2g","both":"2h","guidance":"2i","long":"2j","right":"2k","means":"2l","itself":"2m","names":"2n","general":"2o","take":"2p","we":"2q","fire":"2r","person":"2s","count":"2t","high":"2u","feet":"2v","mathematics":"2w","off":"2x","root":"2y","above":"2z","entry":"2A","go":"2B","hours":"2C","moon":"2D","between":"2E","come":"2F","thing":"2G","among":"2H","shelf":"2I","check":"2J","even":"2K","degrees":"2L","reference":"2M","stand":"2N","chapters":"2O","exactly":"2P","second":"2Q","test":"2R","without":"2S","paper":"2T","still":"2U","until":"2V","david":"2W","gives":"2X","gov":"2Y","israel":"2Z","men":"20","while":"21","wicked":"22","living":"23","minutes":"24","named":"25","power":"26","small":"27","were":"28","hands":"29","law":"3a","nothing":"3b","novel":"3c","order":"3d","read":"3e","state":"3f","information":"3g","sunset":"3h","genesis":"3i","last":"3j","medical":"3k","around":"3l","kindness":"3m","counts":"3n","aaron's":"3o","code":"3p","must":"3q","once":"3r","strength":"3s","sum":"3t","yes":"3u","help":"3v","king":"3w","loving":"3x","food":"3y","runs":"3z","study":"3A","build":"3B","least":"3C","many":"3D","song":"3E","american":"3F","g":"3G","always":"3H","don't":"3I","carried":"3J","land":"3K","family":"3L","field":"3M","greek":"3N","system":"3O","together":"3P","change":"3Q","checked":"3R","holy":"3S","lord":"3T","things":"3U","five":"3V","kind":"3W","love":"3X","road":"3Y","below":"3Z","nations":"30","page":"31","cannot":"32","deep":"33","four":"34","languages":"35","project":"36","voice":"37","carries":"38","inside":"39","keeper's":"4a","night":"4b","real":"4c","search":"4d","should":"4e","works":"4f","am":"4g","death":"4h","sing":"4i","white":"4j","square":"4k","advice":"4l","called":"4m","face":"4n","keeps":"4o","letters":"4p","memory":"4q","righteousness":"4r","tongue":"4s","righteous":"4t","selah":"4u","values":"4v","within":"4w","air":"4x","blood":"4y","comes":"4z","head":"4A","mouth":"4B","such":"4C","answer":"4D","hold":"4E","verb":"4F","whose":"4G","add":"4H","data":"4I","glory":"4J","o":"4K","direct":"4L","half":"4M","item":"4N","open":"4O","pressure":"4P","side":"4Q","body":"4R","child":"4S","gutenberg":"4T","hour":"4U","later":"4V","live":"4W","plain":"4X","psalms":"4Y","ten":"4Z","carry":"40","home":"41","outside":"42","takes":"43","would":"44","blessed":"45","nor":"46","salvation":"47","enemies":"48","fear":"49","area":"5aa","books":"5ab","chief":"5ac","eyes":"5ad","get":"5ae","near":"5af","scholarly":"5ag","end":"5ah","himself":"5ai","latin":"5aj","sea":"5ak","stated":"5al","young":"5am","built":"5an","now":"5ao","some":"5ap","value":"5aq","ways":"5ar","clean":"5as","cut":"5at","heavens":"5au","point":"5av","trust":"5aw","calendar":"5ax","don":"5ay","hear":"5az","mean":"5aA","national":"5aB","often":"5aC","put":"5aD","reading":"5aE","given":"5aF","shape":"5aG","signs":"5aH","single":"5aI","teaching":"5aJ","translation":"5aK","working":"5aL","been":"5aM","extension":"5aN","far":"5aO","source":"5aP","sun":"5aQ","these":"5aR","truth":"5aS","used":"5aT","version":"5aU","alone":"5aV","cause":"5aW","emergency":"5aX","leave":"5aY","makes":"5aZ","musician":"5a0","safe":"5a1","story":"5a2","again":"5a3","edition":"5a4","hard":"5a5","save":"5a6","she":"5a7","squared":"5a8","table":"5a9","exodus":"5ba","log":"5bb","metres":"5bc","service":"5bd","surface":"5be","too":"5bf","true":"5bg","heat":"5bh","level":"5bi","move":"5bj","roughly":"5bk","seconds":"5bl","war":"5bm","writing":"5bn","cold":"5bo","common":"5bp","december":"5bq","dry":"5br","encyclopedia":"5bs","found":"5bt","january":"5bu","left":"5bv","letter":"5bw","russian":"5bx","speak":"5by","act":"5bz","age":"5bA","evil":"5bB","fact":"5bC","fast":"5bD","history":"5bE","instead":"5bF","prime":"5bG","rest":"5bH","trouble":"5bI","walk":"5bJ","waters":"5bK","web":"5bL","brought":"5bM","care":"5bN","counted":"5bO","energy":"5bP","everything":"5bQ","force":"5bR","honest":"5bS","items":"5bT","needs":"5bU","peoples":"5bV","percent":"5bW","six":"5bX","summarised":"5bY","top":"5bZ","wait":"5b0","whom":"5b1","wind":"5b2","aaron":"5b3","deliver":"5b4","door":"5b5","eye":"5b6","inches":"5b7","prayer":"5b8","red":"5b9","script":"5ca","seek":"5cb","servant":"5cc","sound":"5cd","step":"5ce","title":"5cf","turns":"5cg","weather":"5ch","case":"5ci","computation":"5cj","ever":"5ck","just":"5cl","plus":"5cm","protection":"5cn","publication":"5co","refuge":"5cp","rejoice":"5cq","systems":"5cr","thanks":"5cs","april":"5ct","being":"5cu","born":"5cv","held":"5cw","list":"5cx","meaning":"5cy","product":"5cz","rules":"5cA","seat":"5cB","short":"5cC","since":"5cD","stay":"5cE","divided":"5cF","example":"5cG","facts":"5cH","neither":"5cI","pack":"5cJ","steps":"5cK","strong":"5cL","told":"5cM","uses":"5cN","very":"5cO","anything":"5cP","app":"5cQ","bring":"5cR","cross":"5cS","dead":"5cT","ends":"5cU","heard":"5cV","heaven":"5cW","iniquity":"5cX","jacob":"5cY","kept":"5cZ","much":"5c0","next":"5c1","object":"5c2","peace":"5c3","remember":"5c4","rock":"5c5","sons":"5c6","well":"5c7","another":"5c8","car":"5c9","centre":"5da","city":"5db","evening":"5dc","fall":"5dd","falls":"5de","git":"5df","knowledge":"5dg","show":"5dh","spoken":"5di","themselves":"5dj","across":"5dk","aid":"5dl","bless":"5dm","covenant":"5dn","date":"5do","distance":"5dp","human":"5dq","judge":"5dr","london":"5ds","low":"5dt","modern":"5du","morning":"5dv","need":"5dw","pages":"5dx","sign":"5dy","sold":"5dz","son":"5dA","space":"5dB","turned":"5dC","become":"5dD","behold":"5dE","breathing":"5dF","father":"5dG","file":"5dH","follow":"5dI","key":"5dJ","method":"5dK","mighty":"5dL","million":"5dM","play":"5dN","reach":"5dO","return":"5dP","secret":"5dQ","serialised":"5dR","sets":"5dS","sounds":"5dT","speed":"5dU","store":"5dV","tell":"5dW","volumes":"5dX","yet":"5dY","yourself":"5dZ","control":"5d0","eight":"5d1","forms":"5d2","less":"5d3","lift":"5d4","look":"5d5","mind":"5d6","poor":"5d7","rise":"5d8","site":"5d9","wrote":"5ea","zion":"5eb","base":"5ec","codex":"5ed","cover":"5ee","joy":"5ef","lines":"5eg","mass":"5eh","months":"5ei","opens":"5ej","practice":"5ek","present":"5el","sense":"5em","settled":"5en","type":"5eo","acts":"5ep","digit":"5eq","documentation":"5er","famous":"5es","grows":"5et","ice":"5eu","little":"5ev","local":"5ew","rather":"5ex","scale":"5ey","seen":"5ez","start":"5eA","third":"5eB","weight":"5eC","batch":"5eD","beside":"5eE","close":"5eF","could":"5eG","elder":"5eH","equation":"5eI","exact":"5eJ","find":"5eK","foot":"5eL","glad":"5eM","hate":"5eN","here":"5eO","mountains":"5eP","moves":"5eQ","pairs":"5eR","perfect":"5eS","seven":"5eT","size":"5eU","skin":"5eV","speech":"5eW","temperature":"5eX","therefore":"5eY","write":"5eZ","angle":"5e0","britannica":"5e1","building":"5e2","different":"5e3","ear":"5e4","free":"5e5","gave":"5e6","grand":"5e7","health":"5e8","large":"5e9","leaves":"5fa","lost":"5fb","mercy":"5fc","north":"5fd","pass":"5fe","points":"5ff","praises":"5fg","th":"5fh","worked":"5fi","company":"5fj","cry":"5fk","darkness":"5fl","didn't":"5fm","digits":"5fn","equal":"5fo","follows":"5fp","gas":"5fq","length":"5fr","lips":"5fs","middle":"5ft","pain":"5fu","physics":"5fv","presence":"5fw","profile":"5fx","range":"5fy","returns":"5fz","sent":"5fA","silent":"5fB","someone":"5fC","spanish":"5fD","volume":"5fE","arithmetic":"5fF","changes":"5fG","clear":"5fH","engine":"5fI","floor":"5fJ","height":"5fK","hope":"5fL","including":"5fM","library":"5fN","link":"5fO","machine":"5fP","noun":"5fQ","question":"5fR","remove":"5fS","sin":"5fT","tells":"5fU","wrong":"5fV","adversaries":"5fW","battery":"5fX","came":"5fY","declare":"5fZ","divisors":"5f0","double":"5f1","dwell":"5f2","government":"5f3","isaiah":"5f4","kings":"5f5","minute":"5f6","picture":"5f7","reader":"5f8","sentence":"5f9","something":"5ga","spirit":"5gb","taken":"5gc","tree":"5gd","usually":"5ge","ascents":"5gf","average":"5gg","behind":"5gh","chest":"5gi","copied":"5gj","copies":"5gk","encyclopaedia":"5gl","enough":"5gm","everyone":"5gn","faithfulness":"5go","goes":"5gp","headword":"5gq","largest":"5gr","measured":"5gs","might":"5gt","online":"5gu","radius":"5gv","self":"5gw","sky":"5gx","slow":"5gy","span":"5gz","toward":"5gA","triangle":"5gB","account":"5gC","already":"5gD","anger":"5gE","becomes":"5gF","bones":"5gG","breath":"5gH","daily":"5gI","deeds":"5gJ","design":"5gK","early":"5gL","examples":"5gM","generations":"5gN","hot":"5gO","judgment":"5gP","kill":"5gQ","laws":"5gR","mother":"5gS","offering":"5gT","ones":"5gU","path":"5gV","ruling":"5gW","sphere":"5gX","states":"5gY","turning":"5gZ","woman":"5g0","zero":"5g1","according":"5g2","appeared":"5g3","assembly":"5g4","attributed":"5g5","break":"5g6","broken":"5g7","century":"5g8","circle":"5g9","degree":"5ha","drink":"5hb","dust":"5hc","february":"5hd","fixed":"5he","friend":"5hf","house's":"5hg","household":"5hh","inheritance":"5hi","map":"5hj","matter":"5hk","moses":"5hl","omniglot":"5hm","passes":"5hn","pay":"5ho","phone":"5hp","pi":"5hq","primes":"5hr","proven":"5hs","running":"5ht","seed":"5hu","simple":"5hv","stop":"5hw","straight":"5hx","structure":"5hy","though":"5hz","vowels":"5hA","wisdom":"5hB","birth":"5hC","cases":"5hD","computed":"5hE","cool":"5hF","dark":"5hG","error":"5hH","few":"5hI","fix":"5hJ","input":"5hK","justice":"5hL","kit":"5hM","mark":"5hN","money":"5hO","month":"5hP","moved":"5hQ","needed":"5hR","older":"5hS","poem":"5hT","positive":"5hU","python":"5hV","rate":"5hW","ready":"5hX","rendering":"5hY","sequence":"5hZ","sides":"5h0","split":"5h1","stored":"5h2","tests":"5h3","weeks":"5h4","wrath":"5h5","administration":"5h6","box":"5h7","bread":"5h8","content":"5h9","de":"5ia","depth":"5ib","dickens":"5ic","enemy":"5id","exalted":"5ie","fruit":"5if","fully":"5ig","function":"5ih","id":"5ii","john":"5ij","label":"5ik","longer":"5il","making":"5im","marks":"5in","measure":"5io","naming":"5ip","nearly":"5iq","note":"5ir","november":"5is","oh":"5it","possible":"5iu","promise":"5iv","proverbs":"5iw","pull":"5ix","push":"5iy","raised":"5iz","re":"5iA","replace":"5iB","river":"5iC","room":"5iD","server":"5iE","shared":"5iF","shown":"5iG","shows":"5iH","snow":"5iI","speaker":"5iJ","stays":"5iK","stops":"5iL","twelve":"5iM","unless":"5iN","upright":"5iO","went":"5iP","whether":"5iQ","wording":"5iR","adult":"5iS","best":"5iT","burn":"5iU","calls":"5iV","card":"5iW","chain":"5iX","chapter":"5iY","charles":"5iZ","clothing":"5i0","counting":"5i1","created":"5i2","current":"5i3","divide":"5i4","docs":"5i5","doesn't":"5i6","ending":"5i7","endures":"5i8","estate":"5i9","estimates":"5ja","fields":"5jb","finds":"5jc","firm":"5jd","flat":"5je","george":"5jf","gold":"5jg","golden":"5jh","grain":"5ji","grow":"5jj","happen":"5jk","james":"5jl","judges":"5jm","lives":"5jn","loop":"5jo","magazine":"5jp","manuscript":"5jq","md":"5jr","october":"5js","ordinary":"5jt","pickthall":"5ju","proof":"5jv","row":"5jw","shop":"5jx","sleep":"5jy","theorem":"5jz","throw":"5jA","trees":"5jB","unit":"5jC","using":"5jD","warm":"5jE","window":"5jF","winter":"5jG","witness":"5jH","worship":"5jI","wound":"5jJ","anointed":"5jK","apart":"5jL","armies":"5jM","association":"5jN","became":"5jO","browser":"5jP","carbon":"5jQ","claim":"5jR","consciousness":"5jS","disease":"5jT","eggs":"5jU","element":"5jV","empty":"5jW","fathers":"5jX","french":"5jY","generation":"5jZ","heads":"5j0","hearing":"5j1","hide":"5j2","keeping":"5j3","learning":"5j4","lower":"5j5","monthly":"5j6","motion":"5j7","native":"5j8","neck":"5j9","non":"5ka","packs":"5kb","pair":"5kc","paris":"5kd","past":"5ke","plainly":"5kf","prevention":"5kg","price":"5kh","reads":"5ki","reason":"5kj","sanctuary":"5kk","separate":"5kl","serve":"5km","shield":"5kn","sit":"5ko","smallest":"5kp","smoke":"5kq","soon":"5kr","spread":"5ks","teach":"5kt","terms":"5ku","thank":"5kv","today":"5kw","twice":"5kx","wall":"5ky","wilderness":"5kz","wood":"5kA","writes":"5kB","adding":"5kC","almost":"5kD","animals":"5kE","better":"5kF","classification":"5kG","colour":"5kH","consumer":"5kI","cord":"5kJ","dates":"5kK","delivered":"5kL","destroy":"5kM","deuteronomy":"5kN","divisor":"5kO","elements":"5kP","else":"5kQ","enter":"5kR","equals":"5kS","everyday":"5kT","files":"5kU","final":"5kV","forward":"5kW","gathered":"5kX","grammar":"5kY","green":"5kZ","heavy":"5k0","holding":"5k1","jane":"5k2","job":"5k3","july":"5k4","lead":"5k5","leap":"5k6","load":"5k7","loves":"5k8","matters":"5k9","needy":"5la","offer":"5lb","opening":"5lc","piece":"5ld","rising":"5le","round":"5lf","saints":"5lg","saw":"5lh","serial":"5li","several":"5lj","shadow":"5lk","sits":"5ll","soil":"5lm","subject":"5ln","surely":"5lo","thy":"5lp","twenty":"5lq","units":"5lr","watch":"5ls","windows":"5lt","action":"5lu","afflicted":"5lv","answers":"5lw","anyone":"5lx","appointed":"5ly","arm":"5lz","big":"5lA","bleeding":"5lB","builds":"5lC","cast":"5lD","cells":"5lE","characters":"5lF","clock":"5lG","commit":"5lH","copy":"5lI","cost":"5lJ","covered":"5lK","daughter":"5lL","defined":"5lM","description":"5lN","device":"5lO","die":"5lP","direction":"5lQ","discipline":"5lR","divisible":"5lS","eat":"5lT","edge":"5lU","established":"5lV","european":"5lW","evidence":"5lX","except":"5lY","false":"5lZ","fixtures":"5l0","fuel":"5l1","henry":"5l2","hidden":"5l3","jehovah":"5l4","ladder":"5l5","leviticus":"5l6","lies":"5l7","main":"5l8","merciful":"5l9","pieces":"5ma","print":"5mb","proper":"5mc","repeat":"5md","report":"5me","samples":"5mf","series":"5mg","sheep":"5mh","sight":"5mi","sister":"5mj","smaller":"5mk","speaks":"5ml","string":"5mm","teeth":"5mn","term":"5mo","thanksgiving":"5mp","update":"5mq","verbs":"5mr","wet":"5ms","actually":"5mt","arabic":"5mu","bacteria":"5mv","belongs":"5mw","breaks":"5mx","brings":"5my","cambridge":"5mz","choice":"5mA","chronicles":"5mB","class":"5mC","consider":"5mD","container":"5mE","country":"5mF","covers":"5mG","desire":"5mH","dwelling":"5mI","ethnologue":"5mJ","everywhere":"5mK","exposure":"5mL","families":"5mM","figure":"5mN","flesh":"5mO","fresh":"5mP","going":"5mQ","higher":"5mR","lands":"5mS","limit":"5mT","listen":"5mU","moment":"5mV","normal":"5mW","nov":"5mX","objects":"5mY","ordered":"5mZ","perish":"5m0","phi":"5m1","plan":"5m2","plural":"5m3","references":"5m4","remainder":"5m5","saved":"5m6","seal":"5m7","sees":"5m8","seller's":"5m9","servants":"5na","shell":"5nb","sheol":"5nc","shepherd":"5nd","shout":"5ne","stories":"5nf","sword":"5ng","temple":"5nh","throne":"5ni","tom":"5nj","types":"5nk","visible":"5nl","wake":"5nm","wash":"5nn","wife":"5no","abundant":"5np","adds":"5nq","adventures":"5nr","appears":"5ns","authority":"5nt","beginning":"5nu","beyond":"5nv","blessing":"5nw","branch":"5nx","burned":"5ny","chosen":"5nz","classic":"5nA","commission":"5nB","contact":"5nC","cords":"5nD","cried":"5nE","differ":"5nF","errors":"5nG","escape":"5nH","fence":"5nI","flood":"5nJ","frequency":"5nK","grass":"5nL","honor":"5nM","index":"5nN","june":"5nO","licence":"5nP","lists":"5nQ","lived":"5nR","message":"5nS","mozilla":"5nT","natural":"5nU","negative":"5nV","pit":"5nW","position":"5nX","pounds":"5nY","pure":"5nZ","ran":"5n0","rejected":"5n1","remembered":"5n2","reproach":"5n3","rescue":"5n4","roads":"5n5","shade":"5n6","share":"5n7","stars":"5n8","stone":"5n9","storm":"5oa","sums":"5ob","swelling":"5oc","tested":"5od","thousand":"5oe","tongues":"5of","took":"5og","total":"5oh","travel":"5oi","view":"5oj","wider":"5ok","women":"5ol","won":"5om","along":"5on","alphabet":"5oo","animal":"5op","bell":"5oq","bench":"5or","carrying":"5os","cdc":"5ot","civil":"5ou","closed":"5ov","command":"5ow","commanded":"5ox","computing":"5oy","crystal":"5oz","delight":"5oA","dies":"5oB","disappointed":"5oC","doors":"5oD","drawn":"5oE","egypt":"5oF","fahrenheit":"5oG","fails":"5oH","filter":"5oI","finished":"5oJ","followed":"5oK","geometry":"5oL","greeting":"5oM","image":"5oN","keys":"5oO","kilometres":"5oP","labelled":"5oQ","lay":"5oR","looks":"5oS","majesty":"5oT","march":"5oU","marriage":"5oV","material":"5oW","meant":"5oX","measures":"5oY","moral":"5oZ","mouse":"5o0","moving":"5o1","nation":"5o2","oil":"5o3","paths":"5o4","phase":"5o5","phases":"5o6","poison":"5o7","post":"5o8","princes":"5o9","private":"5pa","properly":"5pb","quiet":"5pc","raise":"5pd","reality":"5pe","rendered":"5pf","sake":"5pg","sealed":"5ph","send":"5pi","shelves":"5pj","shine":"5pk","society":"5pl","soft":"5pm","tales":"5pn","thee":"5po","thou":"5pp","unto":"5pq","user":"5pr","verse":"5ps","walks":"5pt","warning":"5pu","waste":"5pv","wild":"5pw","abundance":"5px","afraid":"5py","alike":"5pz","anchor":"5pA","answered":"5pB","appear":"5pC","arise":"5pD","austen":"5pE","bad":"5pF","bed":"5pG","begin":"5pH","boiling":"5pI","bound":"5pJ","bow":"5pK","burning":"5pL","catch":"5pM","chinese":"5pN","closes":"5pO","core":"5pP","counsel":"5pQ","dated":"5pR","daylight":"5pS","died":"5pT","difference":"5pU","distress":"5pV","division":"5pW","dog":"5pX","during":"5pY","electrical":"5pZ","everlasting":"5p0","exists":"5p1","extra":"5p2","fair":"5p3","farm":"5p4","favour":"5p5","fill":"5p6","filled":"5p7","friends":"5p8","functions":"5p9","greatly":"5qa","group":"5qb","horn":"5qc","idea":"5qd","indo":"5qe","instruments":"5qf","kilogram":"5qg","kingdom":"5qh","km":"5qi","laid":"5qj","lamp":"5qk","layer":"5ql","learn":"5qm","linguistic":"5qn","marked":"5qo","metre":"5qp","model":"5qq","multitude":"5qr","novels":"5qs","null":"5qt","occupational":"5qu","occurrences":"5qv","odd":"5qw","onto":"5qx","payment":"5qy","performed":"5qz","please":"5qA","preserve":"5qB","proposal":"5qC","raises":"5qD","ratio":"5qE","reaches":"5qF","readers":"5qG","ruled":"5qH","sabbath":"5qI","sacrifice":"5qJ","scripts":"5qK","seasons":"5qL","settle":"5qM","shelter":"5qN","shut":"5qO","slowly":"5qP","strings":"5qQ","tank":"5qR","testing":"5qS","thought":"5qT","thoughts":"5qU","touch":"5qV","trade":"5qW","try":"5qX","ukrainian":"5qY","understanding":"5qZ","verbatim":"5q0","vowel":"5q1","youth":"5q2","adults":"5q3","ages":"5q4","alive":"5q5","anne":"5q6","art":"5q7","author":"5q8","available":"5q9","batteries":"5ra","beats":"5rb","bottom":"5rc","brown":"5rd","calling":"5re","center":"5rf","centers":"5rg","centuries":"5rh","changed":"5ri","chart":"5rj","choose":"5rk","companion":"5rl","continually":"5rm","cousin":"5rn","cubic":"5ro","danger":"5rp","dawn":"5rq","destroyed":"5rr","dictionary":"5rs","draw":"5rt","drive":"5ru","earlier":"5rv","east":"5rw","endings":"5rx","falling":"5ry","gone":"5rz","goodbye":"5rA","govern":"5rB","greater":"5rC","guide":"5rD","ha":"5rE","hearts":"5rF","images":"5rG","instructions":"5rH","island":"5rI","joshua":"5rJ","joules":"5rK","levels":"5rL","lie":"5rM","lifted":"5rN","loses":"5rO","master":"5rP","match":"5rQ","meet":"5rR","meeting":"5rS","messenger":"5rT","midnight":"5rU","net":"5rV","opposite":"5rW","passport":"5rX","plant":"5rY","portrait":"5rZ","pride":"5r0","prince":"5r1","printed":"5r2","probability":"5r3","problem":"5r4","rises":"5r5","sand":"5r6","scott":"5r7","season":"5r8","security":"5r9","sheet":"5sa","south":"5sb","stage":"5sc","starting":"5sd","survey":"5se","tale":"5sf","tanakh":"5sg","tread":"5sh","treat":"5si","triumph":"5sj","upon":"5sk","vehicle":"5sl","via":"5sm","walls":"5sn","watches":"5so","wear":"5sp","wearing":"5sq","west":"5sr","wickedness":"5ss","william":"5st","wins":"5su","world's":"5sv","added":"5sw","aim":"5sx","al":"5sy","aloud":"5sz","altitude":"5sA","apply":"5sB","apr":"5sC","arrows":"5sD","asaph":"5sE","bare":"5sF","bear":"5sG","bisect":"5sH","block":"5sI","boundary":"5sJ","breaking":"5sK","briggs":"5sL","button":"5sM","cell":"5sN","changing":"5sO","charge":"5sP","checks":"5sQ","choosing":"5sR","christmas":"5sS","climb":"5sT","confusion":"5sU","congregation":"5sV","debt":"5sW","depths":"5sX","destruction":"5sY","divides":"5sZ","dr":"5s0","driver":"5s1","dropped":"5s2","ears":"5s3","earth's":"5s4","either":"5s5","father's":"5s6","fiction":"5s7","fires":"5s8","following":"5s9","forget":"5ta","future":"5tb","gather":"5tc","gift":"5td","gladness":"5te","goats":"5tf","goodness":"5tg","goods":"5th","hall":"5ti","identity":"5tj","inch":"5tk","injuries":"5tl","injury":"5tm","java":"5tn","journey":"5to","leading":"5tp","learns":"5tq","likely":"5tr","literally":"5ts","loss":"5tt","major":"5tu","median":"5tv","meets":"5tw","minus":"5tx","monoxide":"5ty","moon's":"5tz","moons":"5tA","multiply":"5tB","nature":"5tC","network":"5tD","papers":"5tE","performance":"5tF","person's":"5tG","protect":"5tH","purpose":"5tI","quarter":"5tJ","release":"5tK","requests":"5tL","rests":"5tM","reverse":"5tN","rows":"5tO","serves":"5tP","seventh":"5tQ","shakespeare":"5tR","shapes":"5tS","silence":"5tT","silently":"5tU","slave":"5tV","spark's":"5tW","spent":"5tX","spoke":"5tY","spring":"5tZ","stack":"5t0","steady":"5t1","storage":"5t2","struck":"5t3","tears":"5t4","thirteen":"5t5","throat":"5t6","tight":"5t7","tip":"5t8","trap":"5t9","triangular":"5ua","tune":"5ub","txt":"5uc","university":"5ud","velocity":"5ue","watts":"5uf","wells":"5ug","wide":"5uh","workers":"5ui","absolute":"5uj","alarms":"5uk","anatomy":"5ul","angry":"5um","army":"5un","binary":"5uo","bite":"5up","brother":"5uq","burns":"5ur","byte":"5us","cloth":"5ut","coin":"5uu","collection":"5uv","consonants":"5uw","cooking":"5ux","cooperative":"5uy","costs":"5uz","court":"5uA","default":"5uB","definition":"5uC","deliberately":"5uD","department":"5uE","desert":"5uF","document":"5uG","dots":"5uH","due":"5uI","dying":"5uJ","el":"5uK","euclid":"5uL","factor":"5uM","failed":"5uN","faster":"5uO","feel":"5uP","figuratively":"5uQ","flame":"5uR","founding":"5uS","frozen":"5uT","generally":"5uU","gentle":"5uV","gets":"5uW","glorious":"5uX","gods":"5uY","grams":"5uZ","greatest":"5u0","groups":"5u1","guidelines":"5u2","harp":"5u3","helmet":"5u4","holmes":"5u5","humble":"5u6","illness":"5u7","inspection":"5u8","islamic":"5u9","japanese":"5va","jerusalem":"5vb","joseph":"5vc","judah":"5vd","larger":"5ve","led":"5vf","lion":"5vg","nine":"5vh","origin":"5vi","original":"5vj","output":"5vk","personal":"5vl","pipe":"5vm","prefer":"5vn","proved":"5vo","questions":"5vp","qur'an":"5vq","rain":"5vr","reckoning":"5vs","redeem":"5vt","redeemed":"5vu","remains":"5vv","required":"5vw","result":"5vx","rich":"5vy","ride":"5vz","role":"5vA","salt":"5vB","samuel":"5vC","screen":"5vD","sends":"5vE","signal":"5vF","silver":"5vG","soap":"5vH","sources":"5vI","sparkfellow":"5vJ","spelling":"5vK","stages":"5vL","starts":"5vM","stringed":"5vN","stronger":"5vO","surfaces":"5vP","swallowed":"5vQ","theory":"5vR","thermometer":"5vS","thomas":"5vT","thunder":"5vU","tone":"5vV","tool":"5vW","travels":"5vX","treasure":"5vY","triangles":"5vZ","truly":"5v0","vain":"5v1","vocabulary":"5v2","waves":"5v3","weak":"5v4","width":"5v5","wings":"5v6","word's":"5v7","worker":"5v8","workspace":"5v9","abridged":"5wa","acceleration":"5wb","alarm":"5wc","allow":"5wd","amen":"5we","arms":"5wf","athens":"5wg","awesome":"5wh","axis":"5wi","balance":"5wj","battle":"5wk","began":"5wl","belong":"5wm","billion":"5wn","black":"5wo","book's":"5wp","bounds":"5wq","boy":"5wr","buys":"5ws","chemical":"5wt","clinician":"5wu","closing":"5wv","commands":"5ww","condition":"5wx","constant":"5wy","cosine":"5wz","covering":"5wA","creation":"5wB","crown":"5wC","deaths":"5wD","diabetes":"5wE","directly":"5wF","doesn":"5wG","dorian":"5wH","doubling":"5wI","dress":"5wJ","earned":"5wK","editions":"5wL","effect":"5wM","england":"5wN","europe":"5wO","exist":"5wP","failure":"5wQ","feed":"5wR","fever":"5wS","fibonacci":"5wT","figures":"5wU","flock":"5wV","formal":"5wW","formed":"5wX","formula":"5wY","fortune":"5wZ","fourth":"5w0","fractions":"5w1","freezer":"5w2","front":"5w3","furniture":"5w4","further":"5w5","game":"5w6","garage":"5w7","glosses":"5w8","god's":"5w9","grace":"5xa","grey":"5xb","growth":"5xc","halves":"5xd","hazard":"5xe","herself":"5xf","historical":"5xg","honestly":"5xh","hundred":"5xi","increase":"5xj","inherit":"5xk","international":"5xl","issued":"5xm","jacket":"5xn","jekyll":"5xo","joined":"5xp","killed":"5xq","lexicon":"5xr","liddell":"5xs","lifetime":"5xt","lightning":"5xu","lock":"5xv","medicine":"5xw","mid":"5xx","mine":"5xy","missing":"5xz","momentum":"5xA","multiplication":"5xB","multiplies":"5xC","myself":"5xD","narrative":"5xE","neutral":"5xF","noise":"5xG","offerings":"5xH","offspring":"5xI","orbit":"5xJ","patterns":"5xK","platform":"5xL","pleasure":"5xM","portion":"5xN","powers":"5xO","practical":"5xP","professional":"5xQ","program":"5xR","property":"5xS","ratios":"5xT","regular":"5xU","related":"5xV","render":"5xW","replaced":"5xX","reports":"5xY","request":"5xZ","risk":"5x0","sample":"5x1","secretly":"5x2","septic":"5x3","serious":"5x4","shaken":"5x5","shame":"5x6","ships":"5x7","sine":"5x8","sins":"5x9","sometimes":"5ya","speakers":"5yb","statistics":"5yc","strange":"5yd","structures":"5ye","summer":"5yf","surrounded":"5yg","symptoms":"5yh","talk":"5yi","tap":"5yj","temperament":"5yk","tent":"5yl","tents":"5ym","texts":"5yn","tolstoy":"5yo","tools":"5yp","town":"5yq","trusted":"5yr","trusts":"5ys","vision":"5yt","vows":"5yu","walking":"5yv","wealth":"5yw","week":"5yx","weekly":"5yy","wonders":"5yz","zone":"5yA","able":"5yB","aesop":"5yC","aesop's":"5yD","agency":"5yE","agree":"5yF","allowed":"5yG","americas":"5yH","amount":"5yI","answering":"5yJ","approval":"5yK","argument":"5yL","arthur":"5yM","articles":"5yN","attack":"5yO","august":"5yP","beauty":"5yQ","begins":"5yR","belt":"5yS","blow":"5yT","boast":"5yU","boil":"5yV","borrowed":"5yW","boston":"5yX","bowed":"5yY","branches":"5yZ","captain":"5y0","celsius":"5y1","children's":"5y2","clothes":"5y3","codes":"5y4","com":"5y5","consonant":"5y6","contemplation":"5y7","corpus":"5y8","correct":"5y9","cubed":"5za","cup":"5zb","deceitful":"5zc","delivers":"5zd","doctor":"5ze","driven":"5zf","drops":"5zg","edges":"5zh","eleven":"5zi","ember":"5zj","environmental":"5zk","epa":"5zl","equipment":"5zm","event":"5zn","fault":"5zo","fences":"5zp","fetch":"5zq","fifteen":"5zr","fine":"5zs","flow":"5zt","flowing":"5zu","fluid":"5zv","friction":"5zw","graph":"5zx","gravity":"5zy","gray":"5zz","growing":"5zA","hath":"5zB","healthy":"5zC","heater":"5zD","heating":"5zE","heights":"5zF","hello":"5zG","highest":"5zH","hills":"5zI","host":"5zJ","hungry":"5zK","hyde":"5zL","ill":"5zM","ivan":"5zN","kills":"5zO","labels":"5zP","labor":"5zQ","lady":"5zR","layers":"5zS","learned":"5zT","let's":"5zU","lifting":"5zV","lights":"5zW","longest":"5zX","lot":"5zY","marvelous":"5zZ","matches":"5z0","meat":"5z1","meditation":"5z2","metal":"5z3","miss":"5z4","nobody":"5z5","opened":"5z6","oppression":"5z7","origins":"5z8","passed":"5z9","prize":"5Aa","promises":"5Ab","prosperity":"5Ac","protected":"5Ad","protective":"5Ae","prove":"5Af","quickly":"5Ag","quietly":"5Ah","rebuke":"5Ai","remain":"5Aj","repeated":"5Ak","reset":"5Al","resistance":"5Am","reverence":"5An","review":"5Ao","romance":"5Ap","roots":"5Aq","ruin":"5Ar","rulings":"5As","sacred":"5At","saves":"5Au","scroll":"5Av","seas":"5Aw","seats":"5Ax","seller":"5Ay","severe":"5Az","shaped":"5AA","sharp":"5AB","shop's":"5AC","sleeping":"5AD","solid":"5AE","sort":"5AF","squares":"5AG","standards":"5AH","statement":"5AI","strike":"5AJ","stripe":"5AK","style":"5AL","success":"5AM","sudden":"5AN","survive":"5AO","survives":"5AP","syllable":"5AQ","tagged":"5AR","teacher":"5AS","teaches":"5AT","telling":"5AU","tender":"5AV","thin":"5AW","tides":"5AX","toilet":"5AY","torah":"5AZ","townsend":"5A0","trial":"5A1","trip":"5A2","united":"5A3","usual":"5A4","vengeance":"5A5","womb":"5A6","wonderful":"5A7","wondrous":"5A8","worth":"5A9","year's":"5Ba","abraham":"5Bb","actual":"5Bc","adopted":"5Bd","affliction":"5Be","angles":"5Bf","anonymously":"5Bg","approved":"5Bh","arc":"5Bi","ashes":"5Bj","attention":"5Bk","avoid":"5Bl","benjamin":"5Bm","blue":"5Bn","brain":"5Bo","breathe":"5Bp","brothers":"5Bq","bug":"5Br","bytes":"5Bs","cache":"5Bt","cards":"5Bu","cat":"5Bv","causes":"5Bw","cave":"5Bx","chimney":"5By","circuit":"5Bz","clinic":"5BA","clothed":"5BB","clouds":"5BC","coast":"5BD","column":"5BE","comedy":"5BF","comfort":"5BG","condemned":"5BH","containers":"5BI","context":"5BJ","conversation":"5BK","courage":"5BL","courts":"5BM","creature":"5BN","crowd":"5BO","crushed":"5BP","cyrillic":"5BQ","damaged":"5BR","database":"5BS","daughters":"5BT","decimal":"5BU","declared":"5BV","dependencies":"5BW","describes":"5BX","dickens's":"5BY","dishonor":"5BZ","display":"5B0","distinct":"5B1","drown":"5B2","eclipse":"5B3","epic":"5B4","epithet":"5B5","evildoers":"5B6","expected":"5B7","extreme":"5B8","fable":"5B9","fail":"5Ca","faithful":"5Cb","fallen":"5Cc","fatherless":"5Cd","feared":"5Ce","feast":"5Cf","feeling":"5Cg","feels":"5Ch","film":"5Ci","float":"5Cj","forgive":"5Ck","forsake":"5Cl","fraction":"5Cm","framed":"5Cn","freed":"5Co","gallon":"5Cp","german":"5Cq","girl":"5Cr","giving":"5Cs","gracious":"5Ct","grant":"5Cu","greatness":"5Cv","guess":"5Cw","handled":"5Cx","happens":"5Cy","happy":"5Cz","helped":"5CA","hero":"5CB","hill":"5CC","horse":"5CD","infants":"5CE","inner":"5CF","innocent":"5CG","inspect":"5CH","instalments":"5CI","intention":"5CJ","introduction":"5CK","iron":"5CL","joins":"5CM","joint":"5CN","joyful":"5CO","judged":"5CP","jump":"5CQ","kinds":"5CR","korah":"5CS","ladders":"5CT","landing":"5CU","late":"5CV","layout":"5CW","ledger":"5CX","lesson":"5CY","lifts":"5CZ","literature":"5C0","litre":"5C1","litres":"5C2","locked":"5C3","lying":"5C4","machinery":"5C5","manual":"5C6","marries":"5C7","mary":"5C8","matthew":"5C9","melody":"5Da","merge":"5Db","mountain":"5Dc","narrator":"5Dd","newtons":"5De","node":"5Df","nodes":"5Dg","nose":"5Dh","novella":"5Di","ocean":"5Dj","office":"5Dk","orders":"5Dl","osha":"5Dm","pasture":"5Dn","philosophy":"5Do","pitch":"5Dp","placed":"5Dq","plague":"5Dr","possession":"5Ds","posthumously":"5Dt","pour":"5Du","press":"5Dv","priest":"5Dw","proud":"5Dx","quality":"5Dy","quarto":"5Dz","reaching":"5DA","refrigerator":"5DB","remembers":"5DC","renders":"5DD","returned":"5DE","returning":"5DF","revised":"5DG","ring":"5DH","robert":"5DI","ruler":"5DJ","satisfied":"5DK","sayings":"5DL","science":"5DM","seeing":"5DN","setting":"5DO","settles":"5DP","shamed":"5DQ","shed":"5DR","shift":"5DS","skill":"5DT","slavery":"5DU","smith":"5DV","songs":"5DW","speaking":"5DX","spray":"5DY","stopped":"5DZ","strand":"5D0","studies":"5D1","sturdy":"5D2","suddenly":"5D3","switch":"5D4","tables":"5D5","think":"5D6","thousands":"5D7","tire":"5D8","tornado":"5D9","towel":"5Ea","tower":"5Eb","tragedy":"5Ec","transgressions":"5Ed","twain":"5Ee","usage":"5Ef","users":"5Eg","vanity":"5Eh","verses":"5Ei","waiting":"5Ej","wavelength":"5Ek","whatever":"5El","worlds":"5Em","yellow":"5En","younger":"5Eo","yours":"5Ep","alcohol":"5Eq","allah":"5Er","amperes":"5Es","angel":"5Et","arranged":"5Eu","arrives":"5Ev","arrogant":"5Ew","backward":"5Ex","behaviour":"5Ey","believe":"5Ez","bites":"5EA","blind":"5EB","boys":"5EC","british":"5ED","broke":"5EE","bugs":"5EF","candle":"5EG","certain":"5EH","chance":"5EI","character":"5EJ","childhood":"5EK","chill":"5EL","cities":"5EM","classes":"5EN","clears":"5EO","coding":"5EP","coefficient":"5EQ","combined":"5ER","coming":"5ES","committed":"5ET","completed":"5EU","completely":"5EV","computer":"5EW","confession":"5EX","confined":"5EY","confirmed":"5EZ","connection":"5E0","constants":"5E1","conversion":"5E2","correction":"5E3","craft":"5E4","crime":"5E5","crosses":"5E6","cruelty":"5E7","dangerous":"5E8","daniel":"5E9","day's":"5Fa","decides":"5Fb","deck":"5Fc","deficient":"5Fd","derived":"5Fe","destroys":"5Ff","deviation":"5Fg","dividing":"5Fh","dostoevsky":"5Fi","drawing":"5Fj","draws":"5Fk","earliest":"5Fl","ease":"5Fm","effects":"5Fn","electric":"5Fo","enters":"5Fp","epilogue":"5Fq","events":"5Fr","exalt":"5Fs","execution":"5Ft","expanded":"5Fu","exponent":"5Fv","factors":"5Fw","faith":"5Fx","favor":"5Fy","fermat":"5Fz","fight":"5FA","fingers":"5FB","focus":"5FC","foreign":"5FD","forgotten":"5FE","frost":"5FF","frostbite":"5FG","fullness":"5FH","garden":"5FI","gathers":"5FJ","germanic":"5FK","ghost":"5FL","governs":"5FM","greetings":"5FN","grew":"5FO","grid":"5FP","grief":"5FQ","guard":"5FR","handed":"5FS","handle":"5FT","hardy":"5FU","harm":"5FV","hat":"5FW","hears":"5FX","helper":"5FY","hindi":"5FZ","honours":"5F0","hurry":"5F1","husband":"5F2","idols":"5F3","immediately":"5F4","indeed":"5F5","inputs":"5F6","inspected":"5F7","institute":"5F8","interest":"5F9","internet":"5Ga","inward":"5Gb","jeremiah":"5Gc","kinetic":"5Gd","language's":"5Ge","links":"5Gf","listing":"5Gg","louis":"5Gh","lyre":"5Gi","man's":"5Gj","mayo":"5Gk","measurement":"5Gl","melville":"5Gm","mercies":"5Gn","mile":"5Go","mirror":"5Gp","mode":"5Gq","mount":"5Gr","mph":"5Gs","multiplied":"5Gt","murder":"5Gu","neighbors":"5Gv","neighbours":"5Gw","news":"5Gx","newton":"5Gy","nouns":"5Gz","oedipus":"5GA","oldest":"5GB","outer":"5GC","paint":"5GD","parent":"5GE","paul":"5GF","period":"5GG","permanent":"5GH","plane":"5GI","planted":"5GJ","plants":"5GK","plot":"5GL","pool":"5GM","powered":"5GN","prepared":"5GO","prevent":"5GP","principle":"5GQ","proclaim":"5GR","progress":"5GS","prophets":"5GT","proposed":"5GU","prose":"5GV","purchased":"5GW","pursue":"5GX","qahal":"5GY","rare":"5GZ","rarely":"5G0","recommended":"5G1","response":"5G2","resting":"5G3","restore":"5G4","reward":"5G5","riches":"5G6","rides":"5G7","rooms":"5G8","scattered":"5G9","scholars":"5Ha","screens":"5Hb","sections":"5Hc","ship":"5Hd","shock":"5He","sisters":"5Hf","skeleton":"5Hg","skies":"5Hh","smell":"5Hi","sorted":"5Hj","sought":"5Hk","sowing":"5Hl","spaces":"5Hm","sqrt":"5Hn","status":"5Ho","stevenson":"5Hp","stir":"5Hq","stove":"5Hr","streams":"5Hs","stroke":"5Ht","substance":"5Hu","sugar":"5Hv","taught":"5Hw","throughout":"5Hx","thrown":"5Hy","tips":"5Hz","tones":"5HA","touches":"5HB","touching":"5HC","tov":"5HD","treated":"5HE","twist":"5HF","understand":"5HG","unfinished":"5HH","universal":"5HI","upper":"5HJ","venmo":"5HK","vent":"5HL","versions":"5HM","victor":"5HN","violence":"5HO","voltage":"5HP","waits":"5HQ","walkthrough":"5HR","wave":"5HS","widely":"5HT","wire":"5HU","wise":"5HV","witness's":"5HW","wounds":"5HX","york":"5HY","abbey":"5HZ","academy":"5H0","adversary":"5H1","ago":"5H2","aha":"5H3","alef":"5H4","almighty":"5H5","ancient":"5H6","angels":"5H7","apogee":"5H8","appliance":"5H9","argued":"5Ia","ark":"5Ib","array":"5Ic","arrays":"5Id","arrive":"5Ie","ascribe":"5If","ate":"5Ig","atoms":"5Ih","austen's":"5Ii","basic":"5Ij","believing":"5Ik","bend":"5Il","bet":"5Im","bibles":"5In","birds":"5Io","bleach":"5Ip","blocks":"5Iq","border":"5Ir","bot":"5Is","boxes":"5It","burnt":"5Iu","california":"5Iv","campaign":"5Iw","canning":"5Ix","canonical":"5Iy","cars":"5Iz","cash":"5IA","categories":"5IB","caught":"5IC","cease":"5ID","centimetres":"5IE","chains":"5IF","charming":"5IG","checking":"5IH","chemistry":"5II","choices":"5IJ","chooses":"5IK","circles":"5IL","claims":"5IM","classical":"5IN","closest":"5IO","coals":"5IP","collections":"5IQ","columns":"5IR","commonly":"5IS","compare":"5IT","compassion":"5IU","construction":"5IV","consumed":"5IW","counter":"5IX","courtesies":"5IY","cpsc":"5IZ","credential":"5I0","cube":"5I1","cubes":"5I2","curve":"5I3","cutting":"5I4","damage":"5I5","debugging":"5I6","decay":"5I7","deeper":"5I8","defence":"5I9","definitions":"5Ja","deliberate":"5Jb","despised":"5Jc","differences":"5Jd","distilled":"5Je","divine":"5Jf","dominion":"5Jg","dot":"5Jh","dressed":"5Ji","drew":"5Jj","drift":"5Jk","driving":"5Jl","dryer":"5Jm","eaten":"5Jn","edu":"5Jo","education":"5Jp","edward":"5Jq","embers":"5Jr","enclosed":"5Js","endure":"5Jt","escaped":"5Ju","evenly":"5Jv","executes":"5Jw","facing":"5Jx","family's":"5Jy","fears":"5Jz","feature":"5JA","feminine":"5JB","fifth":"5JC","fireworks":"5JD","fits":"5JE","fitting":"5JF","fled":"5JG","flies":"5JH","forest":"5JI","fortress":"5JJ","freeze":"5JK","frequent":"5JL","gap":"5JM","gaps":"5JN","gifts":"5JO","goethe":"5JP","grants":"5JQ","groaning":"5JR","guides":"5JS","habit":"5JT","harder":"5JU","helps":"5JV","het":"5JW","hiding":"5JX","honour":"5JY","horror":"5JZ","hugo":"5J0","hypothermia":"5J1","idiom":"5J2","iniquities":"5J3","injection":"5J4","instruction":"5J5","invention":"5J6","jungle":"5J7","kaprekar":"5J8","keyboard":"5J9","kilograms":"5Ka","koran":"5Kb","lasting":"5Kc","lest":"5Kd","lets":"5Ke","letting":"5Kf","linear":"5Kg","linguistics":"5Kh","loose":"5Ki","loud":"5Kj","loved":"5Kk","lulu":"5Kl","lunar":"5Km","luor":"5Kn","male":"5Ko","medicines":"5Kp","memorial":"5Kq","methods":"5Kr","migration":"5Ks","miles":"5Kt","mixed":"5Ku","mod":"5Kv","mother's":"5Kw","mouths":"5Kx","movement":"5Ky","multiplying":"5Kz","muscle":"5KA","nausea":"5KB","nearby":"5KC","nearest":"5KD","nitrogen":"5KE","normally":"5KF","notes":"5KG","obey":"5KH","official":"5KI","oppressed":"5KJ","organ":"5KK","outlet":"5KL","overflow":"5KM","overwhelmed":"5KN","owner":"5KO","padding":"5KP","pads":"5KQ","paid":"5KR","parallel":"5KS","particles":"5KT","pascals":"5KU","pause":"5KV","perigee":"5KW","phones":"5KX","physical":"5KY","pick":"5KZ","plates":"5K0","plays":"5K1","poetry":"5K2","precious":"5K3","preface":"5K4","premiered":"5K5","preserves":"5K6","printing":"5K7","programme":"5K8","publish":"5K9","pump":"5La","pythagoras":"5Lb","query":"5Lc","quick":"5Ld","quotes":"5Le","rail":"5Lf","rates":"5Lg","rebellious":"5Lh","receive":"5Li","record's":"5Lj","reigns":"5Lk","rejoices":"5Ll","relative":"5Lm","removed":"5Ln","repentance":"5Lo","resonance":"5Lp","respect":"5Lq","revenge":"5Lr","rival":"5Ls","rivers":"5Lt","roll":"5Lu","roman":"5Lv","roof":"5Lw","sacrifices":"5Lx","sailor":"5Ly","school":"5Lz","secure":"5LA","seizure":"5LB","shalom":"5LC","sharing":"5LD","shelf's":"5LE","shortest":"5LF","shortness":"5LG","shot":"5LH","singing":"5LI","sir":"5LJ","sizes":"5LK","slavic":"5LL","slope":"5LM","sorrow":"5LN","souls":"5LO","special":"5LP","species":"5LQ","splits":"5LR","staged":"5LS","star":"5LT","sticks":"5LU","stomach":"5LV","stores":"5LW","stretch":"5LX","student":"5LY","subset":"5LZ","substitute":"5L0","surah":"5L1","sure":"5L2","surround":"5L3","swallow":"5L4","taking":"5L5","temporal":"5L6","tense":"5L7","terror":"5L8","theatre":"5L9","thick":"5Ma","thirst":"5Mb","tick":"5Mc","tissue":"5Md","tourniquet":"5Me","toys":"5Mf","traces":"5Mg","trained":"5Mh","translators":"5Mi","traveller":"5Mj","troubles":"5Mk","typed":"5Ml","unattended":"5Mm","underneath":"5Mn","urgent":"5Mo","validate":"5Mp","valley":"5Mq","variables":"5Mr","vault":"5Ms","verdict":"5Mt","vertical":"5Mu","vessels":"5Mv","victory":"5Mw","visit":"5Mx","wakes":"5My","walked":"5Mz","wealthy":"5MA","whale":"5MB","widest":"5MC","widow":"5MD","wiring":"5ME","wrap":"5MF","writings":"5MG","yah":"5MH","abram":"5MI","access":"5MJ","accessibility":"5MK","account's":"5ML","accounts":"5MM","adonai":"5MN","africa":"5MO","african":"5MP","agreement":"5MQ","alongside":"5MR","altar":"5MS","android":"5MT","appliances":"5MU","appoint":"5MV","architecture":"5MW","areas":"5MX","article":"5MY","asbestos":"5MZ","astronomical":"5M0","atom":"5M1","austronesian":"5M2","author's":"5M3","automatic":"5M4","averages":"5M5","awake":"5M6","band":"5M7","bank":"5M8","basics":"5M9","bath":"5Na","believed":"5Nb","bill":"5Nc","blameless":"5Nd","bodies":"5Ne","bond":"5Nf","booster":"5Ng","brake":"5Nh","breaker":"5Ni","bridge":"5Nj","bright":"5Nk","browsers":"5Nl","buildings":"5Nm","bulls":"5Nn","burden":"5No","buried":"5Np","buying":"5Nq","calm":"5Nr","camera":"5Ns","camp":"5Nt","can't":"5Nu","candles":"5Nv","carmichael":"5Nw","catches":"5Nx","chayim":"5Ny","checklist":"5Nz","clamp":"5NA","clay":"5NB","click":"5NC","climbs":"5ND","cloud":"5NE","codexofreality":"5NF","coefficients":"5NG","collapse":"5NH","collins":"5NI","combinatorics":"5NJ","commits":"5NK","compiler":"5NL","composed":"5NM","composite":"5NN","confident":"5NO","confounded":"5NP","convert":"5NQ","copper":"5NR","council":"5NS","create":"5NT","crush":"5NU","cycle":"5NV","deadly":"5NW","deaf":"5NX","deceit":"5NY","decision":"5NZ","dedication":"5N0","delete":"5N1","density":"5N2","designed":"5N3","desired":"5N4","detail":"5N5","diastolic":"5N6","differs":"5N7","discord":"5N8","dizziness":"5N9","doubles":"5Oa","doyle":"5Ob","drinking":"5Oc","drop":"5Od","drowning":"5Oe","drug":"5Of","dumas":"5Og","ecclesiastes":"5Oh","edom":"5Oi","electricity":"5Oj","eliot":"5Ok","emet":"5Ol","emily":"5Om","entries":"5On","equity":"5Oo","especially":"5Op","establish":"5Oq","estimate":"5Or","euripides":"5Os","exhaust":"5Ot","experience":"5Ou","experiment":"5Ov","explain":"5Ow","extol":"5Ox","faces":"5Oy","faucet":"5Oz","faust":"5OA","federal":"5OB","finally":"5OC","fish":"5OD","flee":"5OE","flees":"5OF","flight":"5OG","floods":"5OH","folio":"5OI","forecast":"5OJ","former":"5OK","fought":"5OL","foundation":"5OM","foundations":"5ON","frame":"5OO","frankenstein":"5OP","freezing":"5OQ","friendship":"5OR","gabriel":"5OS","gender":"5OT","genders":"5OU","gently":"5OV","glands":"5OW","glass":"5OX","goat":"5OY","graphs":"5OZ","grave":"5O0","grazing":"5O1","greedy":"5O2","grill":"5O3","guards":"5O4","guilt":"5O5","hamlet":"5O6","hardy's":"5O7","headers":"5O8","heap":"5O9","heavier":"5Pa","hell":"5Pb","herman":"5Pc","histories":"5Pd","hole":"5Pe","hunger":"5Pf","hurt":"5Pg","hydrogen":"5Ph","identical":"5Pi","immediate":"5Pj","immune":"5Pk","impossible":"5Pl","india":"5Pm","indignation":"5Pn","innocence":"5Po","install":"5Pp","integrity":"5Pq","interlinear":"5Pr","intestine":"5Ps","journal":"5Pt","json":"5Pu","judgments":"5Pv","jules":"5Pw","korean":"5Px","kotlin":"5Py","lack":"5Pz","lang":"5PA","laugh":"5PB","laundry":"5PC","lawyer":"5PD","leak":"5PE","leaving":"5PF","legs":"5PG","lever":"5PH","library's":"5PI","linked":"5PJ","lions":"5PK","livestock":"5PL","loads":"5PM","logarithm":"5PN","logarithmic":"5PO","logged":"5PP","looked":"5PQ","lookup":"5PR","loosen":"5PS","losing":"5PT","losslessly":"5PU","lowest":"5PV","macbeth":"5PW","machines":"5PX","maintain":"5PY","maker":"5PZ","mankind":"5P0","maps":"5P1","marmaduke":"5P2","married":"5P3","marry":"5P4","matching":"5P5","mechanical":"5P6","member":"5P7","members":"5P8","mere":"5P9","merely":"5Qa","merged":"5Qb","mersenne":"5Qc","meta":"5Qd","mill":"5Qe","mishpat":"5Qf","modules":"5Qg","mold":"5Qh","mostly":"5Qi","mourning":"5Qj","muhammad":"5Qk","name's":"5Ql","narrow":"5Qm","nevertheless":"5Qn","noah":"5Qo","northern":"5Qp","odourless":"5Qq","oliver":"5Qr","onward":"5Qs","opener":"5Qt","operation":"5Qu","optional":"5Qv","ordained":"5Qw","outcome":"5Qx","outcomes":"5Qy","outdoors":"5Qz","owns":"5QA","oxygen":"5QB","packets":"5QC","paired":"5QD","pairing":"5QE","parents":"5QF","participle":"5QG","party":"5QH","password":"5QI","pile":"5QJ","pity":"5QK","planting":"5QL","pleasant":"5QM","plots":"5QN","pointed":"5QO","pointing":"5QP","poisoned":"5QQ","poisoning":"5QR","pole":"5QS","policy":"5QT","polygon":"5QU","portable":"5QV","portuguese":"5QW","posture":"5QX","poured":"5QY","preserved":"5QZ","presses":"5Q0","priests":"5Q1","primality":"5Q2","primitive":"5Q3","prison":"5Q4","prisoners":"5Q5","produce":"5Q6","prophet":"5Q7","proposals":"5Q8","pulse":"5Q9","puts":"5Ra","pythagorean":"5Rb","queue":"5Rc","race":"5Rd","radon":"5Re","ranges":"5Rf","recipe":"5Rg","recognised":"5Rh","reduce":"5Ri","refrigerated":"5Rj","reject":"5Rk","reliable":"5Rl","renderings":"5Rm","replaces":"5Rn","republic":"5Ro","requires":"5Rp","rescues":"5Rq","restored":"5Rr","rights":"5Rs","rope":"5Rt","rounded":"5Ru","ruach":"5Rv","ruined":"5Rw","saul":"5Rx","scales":"5Ry","scatter":"5Rz","sealing":"5RA","searches":"5RB","secrets":"5RC","sefer":"5RD","selection":"5RE","sensitive":"5RF","services":"5RG","shakespeare's":"5RH","shore":"5RI","shovel":"5RJ","shoveling":"5RK","signals":"5RL","sinai":"5RM","sinners":"5RN","sofit":"5RO","sorry":"5RP","sorting":"5RQ","spans":"5RR","spends":"5RS","spot":"5RT","springs":"5RU","statutes":"5RV","steadfast":"5RW","stirring":"5RX","stones":"5RY","stranger":"5RZ","strata":"5R0","stream":"5R1","stretches":"5R2","strict":"5R3","suffering":"5R4","sunlight":"5R5","superseded":"5R6","support":"5R7","surprise":"5R8","surviving":"5R9","sweating":"5Sa","swim":"5Sb","systolic":"5Sc","tabernacle":"5Sd","tall":"5Se","tape":"5Sf","taste":"5Sg","teaspoon":"5Sh","temperatures":"5Si","tenth":"5Sj","textbook":"5Sk","thoroughly":"5Sl","tiny":"5Sm","tires":"5Sn","toggles":"5So","token":"5Sp","torque":"5Sq","tractor":"5Sr","trading":"5Ss","traffic":"5St","training":"5Su","transfer":"5Sv","trapped":"5Sw","trembling":"5Sx","tried":"5Sy","troubled":"5Sz","trusting":"5SA","uncle":"5SB","unclear":"5SC","undo":"5SD","untouchable":"5SE","updates":"5SF","upward":"5SG","usda":"5SH","utter":"5SI","valve":"5SJ","vast":"5SK","vermiculite":"5SL","verne":"5SM","versioning":"5SN","virtue":"5SO","volts":"5SP","vomiting":"5SQ","wager":"5SR","wasted":"5SS","watt":"5ST","weakness":"5SU","wears":"5SV","weary":"5SW","won't":"5SX","yard":"5SY","accident":"5SZ","acid":"5S0","acidity":"5S1","activity":"5S2","adam":"5S3","additions":"5S4","advisory":"5S5","afternoon":"5S6","aged":"5S7","algebra":"5S8","alice's":"5S9","allows":"5Ta","almanac":"5Tb","america":"5Tc","anaphylaxis":"5Td","apex":"5Te","apollo":"5Tf","applied":"5Tg","approach":"5Th","archives":"5Ti","arranges":"5Tj","arrow":"5Tk","asah":"5Tl","ashamed":"5Tm","atmosphere":"5Tn","atonement":"5To","attempts":"5Tp","attributes":"5Tq","auto":"5Tr","await":"5Ts","axes":"5Tt","baby":"5Tu","backup":"5Tv","bandage":"5Tw","baqarah":"5Tx","barrier":"5Ty","barriers":"5Tz","baruch":"5TA","basil":"5TB","baum":"5TC","beans":"5TD","bears":"5TE","beat":"5TF","beautiful":"5TG","begun":"5TH","beneath":"5TI","bent":"5TJ","biblical":"5TK","billy":"5TL","bird":"5TM","birthday":"5TN","bloodthirsty":"5TO","bloom":"5TP","blowing":"5TQ","boils":"5TR","bone":"5TS","boundaries":"5TT","brackets":"5TU","bride":"5TV","builders":"5TW","bunk":"5TX","cabin":"5TY","canterbury":"5TZ","caused":"5T0","cedars":"5T1","centimetre":"5T2","central":"5T3","certified":"5T4","channel":"5T5","cheap":"5T6","cheat":"5T7","chemicals":"5T8","child's":"5T9","chokhmah":"5Ua","circulation":"5Ub","circumference":"5Uc","clause":"5Ud","cloak":"5Ue","combinations":"5Uf","commandments":"5Ug","companions":"5Uh","compared":"5Ui","components":"5Uj","computers":"5Uk","concepts":"5Ul","confess":"5Um","confirm":"5Un","consecutive":"5Uo","conspire":"5Up","consume":"5Uq","containing":"5Ur","contents":"5Us","continues":"5Ut","continuous":"5Uu","conventions":"5Uv","conversions":"5Uw","cooked":"5Ux","cooler":"5Uy","corinth":"5Uz","corner":"5UA","correlation":"5UB","coughing":"5UC","course":"5UD","creatures":"5UE","credited":"5UF","cups":"5UG","custom":"5UH","cuts":"5UI","dame":"5UJ","decide":"5UK","decoration":"5UL","deepest":"5UM","deeply":"5UN","defoe":"5UO","dehydration":"5UP","delivery":"5UQ","depart":"5UR","deploy":"5US","described":"5UT","desires":"5UU","despair":"5UV","detective":"5UW","diagnosis":"5UX","diagonal":"5UY","didn":"5UZ","diff":"5U0","dionysia":"5U1","directions":"5U2","dirty":"5U3","disagree":"5U4","doings":"5U5","dose":"5U6","doubt":"5U7","dove":"5U8","dread":"5U9","dreaming":"5Va","earn":"5Vb","easy":"5Vc","eating":"5Vd","eclipses":"5Ve","edah":"5Vf","edited":"5Vg","egyptian":"5Vh","elevation":"5Vi","ellipse":"5Vj","elyon":"5Vk","emphasis":"5Vl","encoding":"5Vm","ended":"5Vn","engines":"5Vo","english's":"5Vp","enthroned":"5Vq","ephraim":"5Vr","epinephrine":"5Vs","equinox":"5Vt","escapes":"5Vu","excellent":"5Vv","execute":"5Vw","exposed":"5Vx","extinguisher":"5Vy","fable's":"5Vz","fainting":"5VA","falsehood":"5VB","familiar":"5VC","fatal":"5VD","feasts":"5VE","feeding":"5VF","feeds":"5VG","fighting":"5VH","fights":"5VI","finger":"5VJ","fireplace":"5VK","flag":"5VL","flammable":"5VM","floating":"5VN","floats":"5VO","flourish":"5VP","fool":"5VQ","foolish":"5VR","forces":"5VS","fortunes":"5VT","france":"5VU","freedom":"5VV","freely":"5VW","fridge":"5VX","fulfill":"5VY","gallons":"5VZ","gematria":"5V0","geometric":"5V1","gogol":"5V2","goose":"5V3","gothic":"5V4","governess":"5V5","grab":"5V6","greens":"5V7","grieved":"5V8","guided":"5V9","guilty":"5Wa","habitation":"5Wb","hail":"5Wc","handling":"5Wd","hang":"5We","harriet":"5Wf","harshad":"5Wg","hated":"5Wh","haven":"5Wi","hazardous":"5Wj","headed":"5Wk","heavily":"5Wl","heir":"5Wm","helpless":"5Wn","hertz":"5Wo","hexagonal":"5Wp","hexameter":"5Wq","holiness":"5Wr","homer":"5Ws","horns":"5Wt","hospital":"5Wu","hosted":"5Wv","hound":"5Ww","houses":"5Wx","html":"5Wy","huck":"5Wz","humidity":"5WA","hunt":"5WB","hunting":"5WC","hybrid":"5WD","ibsen":"5WE","imagined":"5WF","immutable":"5WG","increased":"5WH","indigenous":"5WI","indoors":"5WJ","infant":"5WK","inhabitants":"5WL","inherited":"5WM","instrument":"5WN","insulation":"5WO","interior":"5WP","invalidation":"5WQ","isaac":"5WR","islamicarchives":"5WS","it's":"5WT","jacobs":"5WU","joining":"5WV","joule":"5WW","joyce":"5WX","juice":"5WY","juliet":"5WZ","kadosh":"5W0","kanji":"5W1","keith":"5W2","kelvins":"5W3","kidneys":"5W4","killing":"5W5","kindled":"5W6","king's":"5W7","kingdoms":"5W8","kipling":"5W9","knight":"5Xa","knot":"5Xb","laboratory":"5Xc","landed":"5Xd","leaking":"5Xe","lean":"5Xf","lebanon":"5Xg","legal":"5Xh","limits":"5Xi","lint":"5Xj","liquid":"5Xk","listed":"5Xl","literal":"5Xm","literary":"5Xn","looking":"5Xo","lucas":"5Xp","lymph":"5Xq","macmillan":"5Xr","magic":"5Xs","mail":"5Xt","management":"5Xu","mandarin":"5Xv","manner":"5Xw","manuscripts":"5Xx","massachusetts":"5Xy","mattress":"5Xz","mayim":"5XA","mechanics":"5XB","medea":"5XC","melchizedek":"5XD","micah":"5XE","migrate":"5XF","minerals":"5XG","mines":"5XH","minimum":"5XI","mischief":"5XJ","moby":"5XK","modular":"5XL","montgomery":"5XM","mood":"5XN","motto":"5XO","multi":"5XP","murders":"5XQ","muscles":"5XR","mysterious":"5XS","naloxone":"5XT","nanometres":"5XU","naval":"5XV","navi":"5XW","neighbour":"5XX","nested":"5XY","newspaper":"5XZ","nfpa":"5X0","nicomachus":"5X1","noon":"5X2","northanger":"5X3","notice":"5X4","notre":"5X5","numb":"5X6","occurrence":"5X7","officer":"5X8","offline":"5X9","ohms":"5Ya","operator":"5Yb","ordering":"5Yc","outage":"5Yd","outdoor":"5Ye","overnight":"5Yf","pachad":"5Yg","pacific":"5Yh","package":"5Yi","packet":"5Yj","paine":"5Yk","palm":"5Yl","panel":"5Ym","parameters":"5Yn","parse":"5Yo","partner":"5Yp","paying":"5Yq","pentagon":"5Yr","pentagonal":"5Ys","percentage":"5Yt","perimeter":"5Yu","perishable":"5Yv","permission":"5Yw","persian":"5Yx","persuasion":"5Yy","petitions":"5Yz","pinch":"5YA","pipes":"5YB","plato":"5YC","pluck":"5YD","polar":"5YE","potential":"5YF","poultry":"5YG","pound":"5YH","praised":"5YI","pray":"5YJ","prefers":"5YK","prejudice":"5YL","prepare":"5YM","presentation":"5YN","presents":"5YO","probably":"5YP","produces":"5YQ","production":"5YR","prompt":"5YS","proves":"5YT","pulls":"5YU","punishment":"5YV","pushes":"5YW","qara":"5YX","quadrant":"5YY","queen":"5YZ","quran":"5Y0","rank":"5Y1","ransom":"5Y2","reached":"5Y3","reaction":"5Y4","readable":"5Y5","reasoning":"5Y6","reckon":"5Y7","recovery":"5Y8","recurrence":"5Y9","redemption":"5Za","refusal":"5Zb","regression":"5Zc","regularly":"5Zd","rejoicing":"5Ze","relativity":"5Zf","remainders":"5Zg","repair":"5Zh","repaired":"5Zi","repeating":"5Zj","repeats":"5Zk","retired":"5Zl","rewarded":"5Zm","rewritten":"5Zn","rinse":"5Zo","robinson":"5Zp","rolling":"5Zq","rome":"5Zr","rose":"5Zs","rosetta":"5Zt","route":"5Zu","runtime":"5Zv","russia":"5Zw","safer":"5Zx","sale":"5Zy","salts":"5Zz","satire":"5ZA","satisfy":"5ZB","saving":"5ZC","scan":"5ZD","scarlet":"5ZE","scenes":"5ZF","scepter":"5ZG","scholar":"5ZH","scope":"5ZI","scrolls":"5ZJ","scrub":"5ZK","seeds":"5ZL","selector":"5ZM","semitic":"5ZN","sending":"5ZO","seneca":"5ZP","sensibility":"5ZQ","september":"5ZR","serialisation":"5ZS","served":"5ZT","setup":"5ZU","shadows":"5ZV","shake":"5ZW","shares":"5ZX","sharply":"5ZY","shelley":"5ZZ","shipped":"5Z0","shoot":"5Z1","shorter":"5Z2","shoulder":"5Z3","shrinks":"5Z4","sick":"5Z5","signature":"5Z6","signed":"5Z7","simply":"5Z8","sink":"5Z9","sinned":"50a","sino":"50b","slice":"50c","slurred":"50d","snare":"50e","solar":"50f","solomon's":"50g","sophia":"50h","specific":"50i","specification":"50j","spelled":"50k","splash":"50l","stable":"50m","static":"50n","statute":"50o","stock":"50p","stolen":"50q","stopping":"50r","street":"50s","streets":"50t","sunscreen":"50u","swallows":"50v","swept":"50w","swing":"50x","switches":"50y","sworn":"50z","syntax":"50A","tablet":"50B","tail":"50C","talks":"50D","target":"50E","temporary":"50F","tempted":"50G","tens":"50H","terrors":"50I","testimonies":"50J","theft":"50K","thickness":"50L","thread":"50M","thumb":"50N","thus":"50O","tied":"50P","timeline":"50Q","timers":"50R","torn":"50S","trans":"50T","translations":"50U","travelling":"50V","tremble":"50W","triangle's":"50X","tribe":"50Y","triple":"50Z","tropical":"500","trumpet":"501","twin":"502","tzedakah":"503","understood":"504","unicode":"505","union":"506","unproven":"507","untrusted":"508","urine":"509","variable":"51a","victorian":"51b","views":"51c","virginia":"51d","wardrobe":"51e","warmth":"51f","wars":"51g","watched":"51h","watching":"51i","wedding":"51j","weird":"51k","welcome":"51l","whenever":"51m","whoever":"51n","wholeness":"51o","wholesale":"51p","wilde":"51q","wildfire":"51r","wilkie":"51s","winds":"51t","wine":"51u","woken":"51v","wolf":"51w","wollstonecraft":"51x","worn":"51y","woven":"51z","wrapped":"51A","writer":"51B","you're":"51C","abugida":"51D","accent":"51E","acceptable":"51F","achilles":"51G","acidic":"51H","active":"51I","addition":"51J","address":"51K","adjective":"51L","adjectives":"51M","adjust":"51N","affected":"51O","agrees":"51P","alert":"51Q","alice":"51R","allegory":"51S","allergic":"51T","almah":"51U","amounts":"51V","anchors":"51W","announced":"51X","antibiotics":"51Y","appearance":"51Z","applies":"510","archer":"511","archimedes":"512","archive":"513","argues":"514","arguments":"515","armed":"516","arrange":"517","arrived":"518","arriving":"519","ascend":"52a","aspect":"52b","assembled":"52c","assume":"52d","asthma":"52e","atlantic":"52f","atlas":"52g","attic":"52h","audit":"52i","autumn":"52j","backs":"52k","badge":"52l","bands":"52m","barak":"52n","bartleby":"52o","basement":"52p","bashan":"52q","battery's":"52r","bayes":"52s","becoming":"52t","belonging":"52u","bible's":"52v","bigger":"52w","binding":"52x","binds":"52y","binomial":"52z","biology":"52A","blackwood":"52B","blamelessly":"52C","blankets":"52D","bleed":"52E","blinds":"52F","blisters":"52G","blotted":"52H","blows":"52I","board":"52J","boating":"52K","boats":"52L","body's":"52M","boiled":"52N","boker":"52O","bought":"52P","branching":"52Q","breathes":"52R","britain":"52S","brochure":"52T","bronte":"52U","browns":"52V","brush":"52W","brutal":"52X","buildup":"52Y","bundle":"52Z","burst":"520","business":"521","cached":"522","calculus":"523","candide":"524","castle":"525","casts":"526","catalan":"527","category":"528","cattle":"529","causation":"53a","certainly":"53b","cervantes":"53c","chained":"53d","charger":"53e","chariots":"53f","charity":"53g","charts":"53h","chaucer":"53i","cheaply":"53j","checkpoint":"53k","cherry":"53l","chicago":"53m","chichikov":"53n","christ":"53o","cited":"53p","claimed":"53q","cleaned":"53r","client":"53s","coasts":"53t","coffee":"53u","collisions":"53v","combines":"53w","comic":"53x","compares":"53y","compiled":"53z","completion":"53A","complex":"53B","compose":"53C","compost":"53D","compressions":"53E","conan":"53F","concrete":"53G","concussion":"53H","condemn":"53I","cones":"53J","confused":"53K","conjecture":"53L","connected":"53M","conservation":"53N","considered":"53O","const":"53P","construct":"53Q","contaminated":"53R","contempt":"53S","continent":"53T","contract":"53U","controls":"53V","cooled":"53W","coordinate":"53X","copenhagen":"53Y","cordless":"53Z","corrected":"530","correctly":"531","corrupt":"532","corrupting":"533","cracked":"534","cramps":"535","crane":"536","credit":"537","creosote":"538","cries":"539","crossing":"54a","crowned":"54b","crusoe":"54c","currents":"54d","curse":"54e","cycles":"54f","cylinder":"54g","dabar":"54h","dance":"54i","dante":"54j","david's":"54k","debate":"54l","decaying":"54m","declaration":"54n","decree":"54o","defect":"54p","defend":"54q","defining":"54r","definite":"54s","delights":"54t","dense":"54u","dental":"54v","departed":"54w","descend":"54x","descent":"54y","despite":"54z","destination":"54A","destructive":"54B","determinant":"54C","devised":"54D","devoured":"54E","diarrhoea":"54F","dickinson":"54G","dictionaries":"54H","discomfort":"54I","diseases":"54J","disguise":"54K","disobedience":"54L","distinction":"54M","distresses":"54N","distribution":"54O","disturbed":"54P","dollars":"54Q","doubled":"54R","douglass":"54S","download":"54T","dragged":"54U","drainfield":"54V","dream":"54W","dressers":"54X","dried":"54Y","drifting":"54Z","drifts":"540","drinks":"541","drives":"542","drove":"543","dynamic":"544","earns":"545","earthquake":"546","easiest":"547","easily":"548","edits":"549","eighteen":"55a","eighty":"55b","elders":"55c","electrons":"55d","emunah":"55e","endurance":"55f","enduring":"55g","engineering":"55h","engwebp":"55i","entered":"55j","entire":"55k","epistolary":"55l","equally":"55m","estimated":"55n","ethics":"55o","etymology":"55p","euclidean":"55q","euler":"55r","euler's":"55s","evans":"55t","exceed":"55u","excerpt":"55v","excuse":"55w","executable":"55x","exile":"55y","existing":"55z","expect":"55A","expectations":"55B","expensive":"55C","explicit":"55D","export":"55E","expression":"55F","extend":"55G","faint":"55H","famously":"55I","farmer":"55J","farther":"55K","fasting":"55L","fatihah":"55M","feathers":"55N","fermat's":"55O","fewer":"55P","fierce":"55Q","film's":"55R","finite":"55S","firstborn":"55T","fixing":"55U","flames":"55V","flapper":"55W","floors":"55X","floss":"55Y","fluids":"55Z","foods":"550","foreigners":"551","forks":"552","forsaken":"553","forth":"554","fragment":"555","framework":"556","fruitful":"557","funeral":"558","fyodor":"559","gadol":"56a","garment":"56b","gated":"56c","gentleman":"56d","germs":"56e","getting":"56f","gifted":"56g","girls":"56h","glorify":"56i","gloves":"56j","godly":"56k","grammars":"56l","grapes":"56m","grease":"56n","grouped":"56o","guardrail":"56p","guessing":"56q","habits":"56r","handler":"56s","handy":"56t","hanging":"56u","hangul":"56v","hatred":"56w","headache":"56x","heading":"56y","heart's":"56z","heaters":"56A","heavenly":"56B","hedda":"56C","heritage":"56D","herodotus":"56E","hexagon":"56F","highly":"56G","highway":"56H","holder":"56I","holes":"56J","honey":"56K","horizontal":"56L","hotter":"56M","huckleberry":"56N","humans":"56O","hunts":"56P","hurricane":"56Q","ignore":"56R","iliad":"56S","illustrated":"56T","implication":"56U","import":"56V","incidents":"56W","include":"56X","independent":"56Y","indiana":"56Z","infinitely":"560","inherits":"561","injured":"562","insertion":"563","installed":"564","instant":"565","intended":"566","interesting":"567","irrational":"568","isolate":"569","israel's":"57a","jason":"57b","jerome":"57c","jesus":"57d","judging":"57e","jumper":"57f","jumping":"57g","kafka":"57h","kairos":"57i","kilometre":"57j","kindnesses":"57k","kinsman":"57l","labour":"57m","lacks":"57n","laird":"57o","lampstand":"57p","landmark":"57q","landmarks":"57r","largely":"57s","lasts":"57t","leaning":"57u","leans":"57v","learner":"57w","leftovers":"57x","lighting":"57y","lithium":"57z","loading":"57A","lofty":"57B","logarithms":"57C","longs":"57D","lovers":"57E","lowers":"57F","lungs":"57G","lysistrata":"57H","madame":"57I","magnet":"57J","magnetic":"57K","magnify":"57L","marianne":"57M","masculine":"57N","matrices":"57O","matrix":"57P","maximum":"57Q","mayoclinic":"57R","media":"57S","membership":"57T","metadata":"57U","metric":"57V","milton":"57W","mind's":"57X","mineral":"57Y","mobile":"57Z","mocked":"570","modelled":"571","moderate":"572","moisture":"573","monster":"574","moscow":"575","murdered":"576","murray":"577","museum":"578","musketeers":"579","nasal":"58a","nehemiah":"58b","nerves":"58c","nicholas":"58d","nickleby":"58e","nineteen":"58f","nonsense":"58g","notation":"58h","novel's":"58i","nucleus":"58j","number's":"58k","numbness":"58l","obedience":"58m","obeying":"58n","observatory":"58o","observe":"58p","observer":"58q","occurs":"58r","octal":"58s","odyssey":"58t","offers":"58u","olive":"58v","onegin":"58w","operations":"58x","oracle":"58y","orchard":"58z","orphan":"58A","oscar":"58B","other's":"58C","ounces":"58D","overdose":"58E","owner's":"58F","packed":"58G","packing":"58H","palace":"58I","pants":"58J","paper's":"58K","partial":"58L","parties":"58M","partition":"58N","pascal's":"58O","passing":"58P","passive":"58Q","passover":"58R","pastures":"58S","patient":"58T","perceive":"58U","perfectly":"58V","pesticide":"58W","pestilence":"58X","pharaoh":"58Y","philistia":"58Z","phrase":"580","physiology":"581","pictures":"582","pierre":"583","piles":"584","pleased":"585","poisonous":"586","population":"587","potter":"588","pouring":"589","prediabetes":"59a","prefix":"59b","premiere":"59c","presented":"59d","pretend":"59e","preventing":"59f","preview":"59g","prisoner":"59h","processing":"59i","products":"59j","professor":"59k","project's":"59l","pronic":"59m","properties":"59n","proportion":"59o","proto":"59p","provoked":"59q","publisher":"59r","publishing":"59s","pulitzer":"59t","punish":"59u","pupil":"59v","purse":"59w","pursuing":"59x","pushed":"59y","pushing":"59z","pushkin":"59A","qadash":"59B","quadratic":"59C","qualified":"59D","queries":"59E","quote":"59F","quoted":"59G","rabbit":"59H","radians":"59I","radio":"59J","ramanujan":"59K","readback":"59L","rebelled":"59M","receives":"59N","recognisable":"59O","recognition":"59P","recommends":"59Q","recover":"59R","recursion":"59S","reduced":"59T","refrain":"59U","regarded":"59V","regional":"59W","registers":"59X","rehearsal":"59Y","reign":"59Z","relationship":"590","religion":"591","remembrance":"592","removing":"593","renew":"594","repay":"595","repetition":"596","replacing":"597","reported":"598","reporting":"599","reputation":"6aa","requirements":"6ab","rescuers":"6ac","resistant":"6ad","resists":"6ae","respectable":"6af","responsive":"6ag","rested":"6ah","restores":"6ai","retina":"6aj","retire":"6ak","reuse":"6al","revealed":"6am","revelation":"6an","reversal":"6ao","revival":"6ap","richard":"6aq","rider":"6ar","risen":"6as","rocks":"6at","rolled":"6au","rollover":"6av","romeo":"6aw","rudyard":"6ax","ruins":"6ay","rungs":"6az","safely":"6aA","sales":"6aB","sanitizer":"6aC","sanskrit":"6aD","scandal":"6aE","scene":"6aF","schedule":"6aG","screw":"6aH","searching":"6aI","seating":"6aJ","sector":"6aK","seeks":"6aL","semantics":"6aM","sensation":"6aN","senseless":"6aO","senses":"6aP","separates":"6aQ","separation":"6aR","sequences":"6aS","server's":"6aT","settings":"6aU","shades":"6aV","shakes":"6aW","shifts":"6aX","shilling":"6aY","shines":"6aZ","shipping":"6a0","shivering":"6a1","shower":"6a2","silas":"6a3","similar":"6a4","simpler":"6a5","site's":"6a6","sites":"6a7","sitting":"6a8","sixteen":"6a9","sized":"6ba","sizing":"6bb","slander":"6bc","slang":"6bd","slaughter":"6be","slide":"6bf","slightly":"6bg","slippery":"6bh","slumber":"6bi","smooth":"6bj","snake":"6bk","softens":"6bl","solomon":"6bm","solution":"6bn","solutions":"6bo","sorrows":"6bp","sorts":"6bq","sounding":"6br","soundness":"6bs","southern":"6bt","spare":"6bu","sparklers":"6bv","spine":"6bw","sqlite":"6bx","stacked":"6by","starves":"6bz","station":"6bA","stephen":"6bB","stepping":"6bC","stormy":"6bD","strains":"6bE","strongest":"6bF","structured":"6bG","subjects":"6bH","suite":"6bI","sulfur":"6bJ","sunrise":"6bK","supervision":"6bL","supplication":"6bM","supplied":"6bN","supplies":"6bO","supply":"6bP","supports":"6bQ","supreme":"6bR","sustains":"6bS","sweep":"6bT","swore":"6bU","symbolic":"6bV","tampered":"6bW","tangent":"6bX","tartuffe":"6bY","terminal":"6bZ","tetanus":"6b0","theirs":"6b1","therein":"6b2","thinking":"6b3","threatening":"6b4","thucydides":"6b5","titles":"6b6","todah":"6b7","trace":"6b8","trades":"6b9","traditional":"6ca","trampoline":"6cb","treats":"6cc","trench":"6cd","tribes":"6ce","trillion":"6cf","trollope":"6cg","trumpets":"6ch","twelfth":"6ci","typically":"6cj","uncertainty":"6ck","undefined":"6cl","underground":"6cm","undone":"6cn","unhappy":"6co","unhealthy":"6cp","unique":"6cq","uniqueness":"6cr","unknown":"6cs","unnamed":"6ct","unused":"6cu","usable":"6cv","valiantly":"6cw","vanishes":"6cx","vapour":"6cy","variety":"6cz","vegetables":"6cA","verification":"6cB","vessel":"6cC","vindication":"6cD","violent":"6cE","virgil":"6cF","virtual":"6cG","viruses":"6cH","visited":"6cI","visitor":"6cJ","waking":"6cK","wanders":"6cL","warns":"6cM","washer":"6cN","wastes":"6cO","watson":"6cP","website":"6cQ","weeping":"6cR","weigh":"6cS","weighs":"6cT","weighted":"6cU","welfare":"6cV","wharton":"6cW","widening":"6cX","wikipedia":"6cY","wishes":"6cZ","withered":"6c0","witnessed":"6c1","witnesses":"6c2","workhorse":"6c3","workplace":"6c4","worldwide":"6c5","worse":"6c6","worst":"6c7","wrench":"6c8","wrist":"6c9","yahweh":"6da","abandoned":"6db","abandons":"6dc","abdominal":"6dd","abhorred":"6de","abundantly":"6df","accepts":"6dg","accounted":"6dh","accused":"6di","adapted":"6dj","addressed":"6dk","adjusted":"6dl","adventure":"6dm","adversity":"6dn","afterwards":"6do","agamemnon":"6dp","alexandre":"6dq","altogether":"6dr","alyosha":"6ds","amicable":"6dt","ammonia":"6du","ancestor":"6dv","anchoring":"6dw","anguish":"6dx","announcement":"6dy","announces":"6dz","another's":"6dA","anywhere":"6dB","appleton":"6dC","aristophanes":"6dD","aristotle":"6dE","arrangements":"6dF","asiatic":"6dG","assigned":"6dH","attacker":"6dI","attacks":"6dJ","attempt":"6dK","auguste":"6dL","authors":"6dM","automorphic":"6dN","background":"6dO","backwards":"6dP","bargain":"6dQ","baseline":"6dR","batches":"6dS","beneficent":"6dT","beowulf":"6dU","berakhah":"6dV","besides":"6dW","bibliographic":"6dX","blanket":"6dY","blesses":"6dZ","blinded":"6d0","boccaccio":"6d1","bookcases":"6d2","breakpoints":"6d3","breaths":"6d4","bringing":"6d5","brooke's":"6d6","builder's":"6d7","burdens":"6d8","butler's":"6d9","cabbage":"6ea","calcium":"6eb","calculation":"6ec","calendar's":"6ed","captions":"6ee","carroll":"6ef","catastrophic":"6eg","cathedral":"6eh","caution":"6ei","centred":"6ej","centripetal":"6ek","certainty":"6el","challenge":"6em","channels":"6en","chapman":"6eo","chariot":"6ep","charlotte":"6eq","checker":"6er","chekhov's":"6es","cherished":"6et","chesterton":"6eu","chicken":"6ev","chimneys":"6ew","choking":"6ex","circulatory":"6ey","citation":"6ez","classically":"6eA","cleaner":"6eB","cleanup":"6eC","clearance":"6eD","clearly":"6eE","cluster":"6eF","coincidence":"6eG","coliform":"6eH","collapsed":"6eI","collects":"6eJ","college":"6eK","coloured":"6eL","colours":"6eM","comforted":"6eN","commandment":"6eO","comment":"6eP","commercial":"6eQ","community":"6eR","complaint":"6eS","complexity":"6eT","compound":"6eU","condenses":"6eV","conditions":"6eW","confidence":"6eX","conscience":"6eY","consistent":"6eZ","constantly":"6e0","contain":"6e1","contend":"6e2","contest":"6e3","continue":"6e4","convention":"6e5","converge":"6e6","converting":"6e7","convict":"6e8","convocation":"6e9","cooling":"6fa","copperfield":"6fb","coprime":"6fc","copyright":"6fd","corinthians":"6fe","correctable":"6ff","cosines":"6fg","costume":"6fh","countenance":"6fi","countries":"6fj","cousins":"6fk","creates":"6fl","critics":"6fm","cultivate":"6fn","cursing":"6fo","cursive":"6fp","cylinders":"6fq","dactylic":"6fr","dalloway":"6fs","daytime":"6ft","debated":"6fu","decades":"6fv","decameron":"6fw","decibel":"6fx","decided":"6fy","decipherment":"6fz","decisions":"6fA","defaults":"6fB","defences":"6fC","defensible":"6fD","defiled":"6fE","defines":"6fF","deleted":"6fG","deletion":"6fH","deliverance":"6fI","deliverer":"6fJ","denslow":"6fK","dependency":"6fL","depending":"6fM","derision":"6fN","descendants":"6fO","describe":"6fP","describing":"6fQ","desolate":"6fR","despise":"6fS","destiny":"6fT","devanagari":"6fU","developed":"6fV","devices":"6fW","devil's":"6fX","dialects":"6fY","dialogue":"6fZ","diapers":"6f0","diaspora":"6f1","differently":"6f2","digital":"6f3","diligently":"6f4","dionysus":"6f5","dioxide":"6f6","disaster":"6f7","disciplines":"6f8","discovers":"6f9","disgrace":"6ga","dismayed":"6gb","disposal":"6gc","dispose":"6gd","dispute":"6ge","distances":"6gf","distant":"6gg","district":"6gh","disturb":"6gi","documented":"6gj","downloads":"6gk","dracula":"6gl","drainage":"6gm","drawers":"6gn","drawings":"6go","drowsiness":"6gp","dwellings":"6gq","eccentricity":"6gr","educate":"6gs","educational":"6gt","effective":"6gu","efficiently":"6gv","ekklesia":"6gw","eliot's":"6gx","elizabeth":"6gy","endless":"6gz","endocrine":"6gA","engulfment":"6gB","enlarged":"6gC","enormous":"6gD","entirely":"6gE","enumeration":"6gF","epictetus":"6gG","episode":"6gH","equiano":"6gI","escalation":"6gJ","essential":"6gK","estate's":"6gL","ethiopia":"6gM","evolution":"6gN","exception":"6gO","exceptions":"6gP","excerpts":"6gQ","executed":"6gR","exertion":"6gS","exhaustion":"6gT","expectation":"6gU","explains":"6gV","explanation":"6gW","extraordinary":"6gX","fabricate":"6gY","factorization":"6gZ","factory":"6g0","failing":"6g1","faithfully":"6g2","fastened":"6g3","fastest":"6g4","favorable":"6g5","favourite":"6g6","fellowship":"6g7","fictional":"6g8","fielding":"6g9","fierceness":"6ha","figurative":"6hb","finding":"6hc","fireplaces":"6hd","firmness":"6he","fixture":"6hf","flanders":"6hg","flashlight":"6hh","fleeing":"6hi","flooding":"6hj","flushing":"6hk","footstool":"6hl","forbidden":"6hm","forgave":"6hn","forgiven":"6ho","forgiveness":"6hp","forgiving":"6hq","formats":"6hr","forwards":"6hs","founded":"6ht","foundling":"6hu","fourteen":"6hv","fragments":"6hw","franklin":"6hx","frederick":"6hy","friendships":"6hz","frontier":"6hA","fundamental":"6hB","gallery":"6hC","gargantua":"6hD","garments":"6hE","gaskell":"6hF","gathering":"6hG","generator":"6hH","generics":"6hI","genitals":"6hJ","genuinely":"6hK","germain":"6hL","gevurah":"6hM","gilgamesh":"6hN","goddard":"6hO","google's":"6hP","grahame":"6hQ","grasshopper":"6hR","gravitational":"6hS","gregorian":"6hT","grimm's":"6hU","grouping":"6hV","habakkuk":"6hW","haggard":"6hX","handsome":"6hY","handwashing":"6hZ","happened":"6h0","happiness":"6h1","hardiness":"6h2","hardware":"6h3","harmonic":"6h4","headline":"6h5","hearthkeeper":"6h6","heatstroke":"6h7","hebrew's":"6h8","helpers":"6h9","helping":"6ia","heroine":"6ib","hiragana":"6ic","hissing":"6id","holiday":"6ie","homeland":"6if","honoured":"6ig","hormone":"6ih","hormones":"6ii","however":"6ij","hundreds":"6ik","hypotenuse":"6il","hypothesis":"6im","icelandic":"6in","ideally":"6io","identified":"6ip","illustrations":"6iq","imports":"6ir","improve":"6is","inability":"6it","included":"6iu","includes":"6iv","incubator":"6iw","independence":"6ix","individual":"6iy","infection":"6iz","influence":"6iA","ingestion":"6iB","injector":"6iC","inquire":"6iD","inspectable":"6iE","instruct":"6iF","integers":"6iG","integral":"6iH","internal":"6iI","interrupter":"6iJ","interruption":"6iK","intestines":"6iL","invented":"6iM","inventory":"6iN","involving":"6iO","isaiah's":"6iP","islands":"6iQ","italian":"6iR","ivanhoe":"6iS","jacobsthal":"6iT","jeduthun":"6iU","jonathan":"6iV","karamazov":"6iW","karenina":"6iX","katakana":"6iY","ketuvim":"6iZ","kickback":"6i0","killers":"6i1","kilowatt":"6i2","kinship":"6i3","kitchen":"6i4","labelling":"6i5","latching":"6i6","latitude":"6i7","laughter":"6i8","leagues":"6i9","leatherstocking":"6ja","lengths":"6jb","libraries":"6jc","license":"6jd","listens":"6je","lockfile":"6jf","locusts":"6jg","loudness":"6jh","lovingkindness":"6ji","loyalty":"6jj","lymphatic":"6jk","madding":"6jl","madeleine":"6jm","magnets":"6jn","magnitude":"6jo","mainland":"6jp","maintained":"6jq","majestic":"6jr","maker's":"6js","malachi":"6jt","manasseh":"6ju","manufacturer's":"6jv","margaret":"6jw","marking":"6jx","masoretic":"6jy","materials":"6jz","mathematical":"6jA","meaningful":"6jB","mechanism":"6jC","medieval":"6jD","meditate":"6jE","meribah":"6jF","messengers":"6jG","metamorphoses":"6jH","metamorphosis":"6jI","metrics":"6jJ","michael":"6jK","microbes":"6jL","micrograms":"6jM","microseconds":"6jN","microsoft":"6jO","middlemarch":"6jP","migrations":"6jQ","milliamps":"6jR","millimetre":"6jS","minchah":"6jT","mississippi":"6jU","mistake":"6jV","mistakes":"6jW","modified":"6jX","montaigne":"6jY","moonstone":"6jZ","motzkin":"6j0","mouthparts":"6j1","multiple":"6j2","musical":"6j3","mutating":"6j4","mystery":"6j5","nachalah":"6j6","narration":"6j7","narratives":"6j8","neglect":"6j9","neighbor":"6ka","neighbor's":"6kb","nervous":"6kc","netzach":"6kd","newton's":"6ke","nightmare":"6kf","nostrils":"6kg","noticed":"6kh","nutrients":"6ki","object's":"6kj","observation":"6kk","offered":"6kl","operators":"6km","ordinances":"6kn","otherwise":"6ko","outlast":"6kp","outward":"6kq","overall":"6kr","overhead":"6ks","overlap":"6kt","overlooked":"6ku","override":"6kv","overtake":"6kw","overviews":"6kx","packages":"6ky","palaces":"6kz","palindromic":"6kA","pamphlet":"6kB","pantagruel":"6kC","paradise":"6kD","parameterised":"6kE","parentheses":"6kF","parking":"6kG","parliament":"6kH","particle":"6kI","partitions":"6kJ","passages":"6kK","passwords":"6kL","patiently":"6kM","pediatrics":"6kN","peloponnesian":"6kO","penniless":"6kP","permissions":"6kQ","permutations":"6kR","petersburg":"6kS","phonology":"6kT","pictured":"6kU","pierced":"6kV","pilgrim's":"6kW","plagued":"6kX","planning":"6kY","plastic":"6kZ","plausible":"6k0","plotted":"6k1","plumber":"6k2","plumbing":"6k3","plunder":"6k4","pointers":"6k5","polaris":"6k6","politics":"6k7","polynomial":"6k8","popular":"6k9","populations":"6la","possibly":"6lb","posterity":"6lc","potter's":"6ld","prayers":"6le","precepts":"6lf","precise":"6lg","prepares":"6lh","preparing":"6li","prepositions":"6lj","preservation":"6lk","prevail":"6ll","previous":"6lm","primorials":"6ln","principal":"6lo","privilege":"6lp","problems":"6lq","procedure":"6lr","professionals":"6ls","prolonged":"6lt","promised":"6lu","promptly":"6lv","prompts":"6lw","pronounced":"6lx","propane":"6ly","prophecy":"6lz","proportions":"6lA","protein":"6lB","provide":"6lC","provider":"6lD","provincial":"6lE","publishers":"6lF","pyramid":"6lG","quantifiers":"6lH","quantum":"6lI","quixote":"6lJ","rabelais":"6lK","raising":"6lL","reader's":"6lM","rebellion":"6lN","rebuilt":"6lO","received":"6lP","recipes":"6lQ","reckoned":"6lR","rectangle":"6lS","recurring":"6lT","redcross":"6lU","redeemer":"6lV","refined":"6lW","rejoiced":"6lX","released":"6lY","releases":"6lZ","reminder":"6l0","remotes":"6l1","renounced":"6l2","repeatedly":"6l3","rescued":"6l4","research":"6l5","resolve":"6l6","respirator":"6l7","respond":"6l8","responders":"6l9","responses":"6ma","results":"6mb","retelling":"6mc","retrofit":"6md","reversible":"6me","revision":"6mf","revived":"6mg","rewrite":"6mh","rightly":"6mi","roaring":"6mj","rubbing":"6mk","ruinous":"6ml","sackcloth":"6mm","sailor's":"6mn","satisfies":"6mo","scheduled":"6mp","scientific":"6mq","scoffing":"6mr","scribner's":"6ms","scripture":"6mt","scriptures":"6mu","scrooge":"6mv","seizures":"6mw","selectors":"6mx","selling":"6my","seneca's":"6mz","sentences":"6mA","separately":"6mB","septuagint":"6mC","servers":"6mD","severely":"6mE","shabath":"6mF","shabbat":"6mG","shaddai":"6mH","shaking":"6mI","sherlock":"6mJ","shining":"6mK","shortened":"6mL","sickness":"6mM","sidereal":"6mN","sideways":"6mO","simplify":"6mP","simpson":"6mQ","singular":"6mR","skeletal":"6mS","sliding":"6mT","slipped":"6mU","soldier":"6mV","soldiers":"6mW","solving":"6mX","somewhere":"6mY","sophocles":"6mZ","specifically":"6m0","specificity":"6m1","spectrum":"6m2","speedily":"6m3","splendour":"6m4","started":"6m5","statements":"6m6","stating":"6m7","steadiness":"6m8","sterile":"6m9","steward":"6na","stirred":"6nb","storing":"6nc","storytelling":"6nd","strangers":"6ne","stratum":"6nf","strengthen":"6ng","stresses":"6nh","stretched":"6ni","strictly":"6nj","strikes":"6nk","striking":"6nl","strokes":"6nm","stronghold":"6nn","strongly":"6no","subpart":"6np","subscription":"6nq","subtitle":"6nr","subtract":"6ns","suggestion":"6nt","suggests":"6nu","suicide":"6nv","suitors":"6nw","sunburn":"6nx","sunglasses":"6ny","surrounds":"6nz","suspect":"6nA","swann's":"6nB","syllabary":"6nC","syllabics":"6nD","synodic":"6nE","tablespoons":"6nF","tablets":"6nG","talking":"6nH","tambourine":"6nI","taxicab":"6nJ","technical":"6nK","tenfold":"6nL","terrify":"6nM","testify":"6nN","thawing":"6nO","theories":"6nP","thermometers":"6nQ","thirsty":"6nR","thornton":"6nS","throwing":"6nT","thrusts":"6nU","thursday":"6nV","tibetan":"6nW","tighter":"6nX","tightly":"6nY","toddlers":"6nZ","tornadoes":"6n0","tortoise":"6n1","totient":"6n2","tractors":"6n3","traditionally":"6n4","transactions":"6n5","translates":"6n6","transliteration":"6n7","travelled":"6n8","treasured":"6n9","treatment":"6oa","trembled":"6ob","tribute":"6oc","trigger":"6od","triples":"6oe","tristram":"6of","turkish":"6og","twain's":"6oh","twentieth":"6oi","twisting":"6oj","typical":"6ok","ultraviolet":"6ol","unauthorized":"6om","unchanged":"6on","unchanging":"6oo","unrighteousness":"6op","unstable":"6oq","untrained":"6or","unusual":"6os","unusually":"6ot","unwoken":"6ou","upholds":"6ov","uprightness":"6ow","utility":"6ox","utterson":"6oy","validation":"6oz","valleys":"6oA","venomous":"6oB","ventilated":"6oC","verne's":"6oD","versioned":"6oE","vertices":"6oF","viewport":"6oG","village":"6oH","villain":"6oI","vindicate":"6oJ","visiting":"6oK","volcano":"6oL","voyages":"6oM","water's":"6oN","weakens":"6oO","werther":"6oP","western":"6oQ","westminster":"6oR","whitman":"6oS","wickedly":"6oT","widened":"6oU","wikisource":"6oV","wilde's":"6oW","winning":"6oX","witches":"6oY","withhold":"6oZ","wonderland":"6o0","wuthering":"6o1","yorkshire":"6o2","zechariah":"6o3","abolitionist":"6o4","antihistamines":"6o5","appendicular":"6o6","applications":"6o7","approximation":"6o8","approximations":"6o9","asynchronous":"6pa","austroasiatic":"6pb","authenticated":"6pc","autobiographical":"6pd","backtracking":"6pe","baskervilles":"6pf","breathlessness":"6pg","chronological":"6ph","codexofrealityshop":"6pi","commissioned":"6pj","completeness":"6pk","comprehensions":"6pl","computations":"6pm","concatenation":"6pn","concentrated":"6po","concentration":"6pp","congregations":"6pq","consequences":"6pr","contemplative":"6ps","continuation":"6pt","continuously":"6pu","contractions":"6pv","conventionally":"6pw","conversations":"6px","convocations":"6py","coordination":"6pz","cosmopolitan":"6pA","cryptography":"6pB","cryptosporidium":"6pC","derangements":"6pD","descriptions":"6pE","discriminant":"6pF","disinfecting":"6pG","distinctions":"6pH","distinguishing":"6pI","dostoevsky's":"6pJ","electricians":"6pK","electromagnetic":"6pL","explanations":"6pM","factorisation":"6pN","fermentation":"6pO","generational":"6pP","historically":"6pQ","hypertension":"6pR","hypochlorite":"6pS","indefinitely":"6pT","independently":"6pU","inequalities":"6pV","installments":"6pW","interpretation":"6pX","investigator":"6pY","lippincott's":"6pZ","measurements":"6p0","mediterranean":"6p1","narcissistic":"6p2","neighbouring":"6p3","noncombustible":"6p4","observability":"6p5","occasionally":"6p6","parameterise":"6p7","particularly":"6p8","philadelphia":"6p9","rearrangements":"6qa","reconstructed":"6qb","representation":"6qc","significantly":"6qd","strangulation":"6qe","substantially":"6qf","transformation":"6qg","transformations":"6qh","transgressors":"6qi","transylvania":"6qj","treacherously":"6qk","trigonometry":"6ql","unresponsive":"6qm","walkthrough's":"6qn","zeckendorf's":"6qo"},"labels":{"FACT":"~F","FICTION":"~T","LORE-TRADITION":"~R","RECIPE":"~C","RECORD":"~S","SACRED TEXT":"~L","SCHEMA":"~D","TEACHING":"~X"}};

  var CONSTS = {"PARTICLES": ["!", "#", "'", "(", ")", "*", "+", "<", "=", ">", "?", "@", "A", "B", "G", "H", "K", "M", "N", "O", "P", "b", "d", "e", "g", "h", "i", "j", "k", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"], "PARTICLE_CANON": {"!": "not", "?": "ask", "+": "and", "=": "is", ">": "leads to", "<": "part of", "B": "because", "d": "do", "h": "have", "k": "know", "s": "say", "w": "want", "i": "I", "u": "you", "g": "ground", "r": "record", "v": "stood", "x": "refused", "o": "owed", "j": "new", "b": "before", "t": "time", "q": "place", "e": "this", "y": "same", "z": "other", "p": "part", "A": "all", "N": "none", "O": "one", "M": "more", "*": "spark", "G": "gate", "H": "hearth", "K": "keeper", "P": "pattern"}, "DOUBLES": {"!!": "never", "MM": "most"}, "VARIANTS": {"has": ["h", "s"], "had": ["h", "d"], "having": ["h", "g"], "does": ["d", "s"], "did": ["d", "d"], "doing": ["d", "g"], "done": ["d", "n"], "knows": ["k", "s"], "knew": ["k", "d"], "knowing": ["k", "g"], "known": ["k", "n"], "says": ["s", "s"], "said": ["s", "d"], "saying": ["s", "g"], "wants": ["w", "s"], "wanted": ["w", "d"], "wanting": ["w", "g"], "grounds": ["g", "s"], "records": ["r", "s"], "recorded": ["r", "d"], "stands": ["v", "s"], "standing": ["v", "g"], "refuses": ["x", "s"], "refusing": ["x", "g"], "owes": ["o", "s"], "times": ["t", "s"], "places": ["q", "s"], "others": ["z", "s"], "parts": ["p", "s"], "newer": ["j", "r"], "newest": ["j", "t"], "sparks": ["*", "s"], "gates": ["G", "s"], "keepers": ["K", "s"], "asks": ["?", "s"], "asked": ["?", "d"], "asking": ["?", "g"]}, "SUFFIXES": ["d", "g", "n", "r", "s", "t"]};

function createTinymarkCodec(TABLES, CONSTS, md5Hex) {
  "use strict";
  /* The tiny-mark codec, ported line for line from the office's
   * tinymarks.py (dictionary stamp aab97673): the tokenizer, the
   * word road (particles, variants, atoms, molecules, literals),
   * the stream parser, and the canonical rendering are the
   * Python's own, so a stream this port writes is a stream the
   * office reads, byte for byte, and the other way round.
   * Prose round-trips canonically (the standing standard);
   * data bodies (D: blocks) ride whole and byte-exact. */

  var atoms = TABLES.atoms;
  var molecules = TABLES.molecules;
  var labels = TABLES.labels;
  var PARTICLE_SET = new Set(CONSTS.PARTICLES);
  var PARTICLE_CANON = CONSTS.PARTICLE_CANON;
  var DOUBLES = CONSTS.DOUBLES;
  var VARIANTS = CONSTS.VARIANTS;
  var SUFFIX_SET = new Set(CONSTS.SUFFIXES);

  var BASE_WORDS = {};
  Object.keys(PARTICLE_CANON).forEach(function (g) {
    BASE_WORDS[PARTICLE_CANON[g].toLowerCase()] = g;
  });
  var DOUBLE_WORDS = {};
  Object.keys(DOUBLES).forEach(function (k) { DOUBLE_WORDS[DOUBLES[k]] = k; });
  var REV_VARIANTS = {};
  Object.keys(VARIANTS).forEach(function (w) {
    REV_VARIANTS[VARIANTS[w][0] + "|" + VARIANTS[w][1]] = w;
  });
  var revAtoms = {};
  Object.keys(atoms).forEach(function (w) { revAtoms[atoms[w]] = w; });
  var revMol = {};
  Object.keys(molecules).forEach(function (w) { revMol[molecules[w]] = w; });
  var revLabels = {};
  Object.keys(labels).forEach(function (l) { revLabels[labels[l]] = l; });

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }
  function isCased(ch) { return ch.toLowerCase() !== ch.toUpperCase(); }
  function isUpperCh(ch) { return isCased(ch) && ch === ch.toUpperCase(); }
  function isLowerCh(ch) { return isCased(ch) && ch === ch.toLowerCase(); }
  function isUpperWord(w) {
    var cased = false;
    for (var i = 0; i < w.length; i++) {
      if (isCased(w[i])) {
        cased = true;
        if (!isUpperCh(w[i])) return false;
      }
    }
    return cased;
  }

  /* The dictionary stamp, re-derived the Python way: md5 of the
   * canonical JSON of {atoms, molecules, labels} (keys sorted,
   * the json.dumps separators, non-ASCII escaped), first 8 hex.
   * A port whose tables drifted derives a different stamp and
   * is refused whole wherever the stamp is checked. */
  function pyJsonStr(s) {
    var out = '"';
    for (var i = 0; i < s.length; i++) {
      var cp = s.codePointAt(i);
      var ch = String.fromCodePoint(cp);
      i += ch.length - 1;
      if (ch === '"') out += '\\"';
      else if (ch === "\\") out += "\\\\";
      else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (ch === "\b") out += "\\b";
      else if (ch === "\f") out += "\\f";
      else if (cp < 0x20 || cp === 0x7f) {
        out += "\\u" + cp.toString(16).padStart(4, "0");
      } else if (cp > 0x7e) {
        if (cp <= 0xffff) {
          out += "\\u" + cp.toString(16).padStart(4, "0");
        } else {
          var v = cp - 0x10000;
          out += "\\u" + (0xd800 + (v >> 10)).toString(16).padStart(4, "0");
          out += "\\u" + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, "0");
        }
      } else out += ch;
    }
    return out + '"';
  }
  function pyJsonFlat(obj) {
    var keys = Object.keys(obj).sort();
    return "{" + keys.map(function (k) {
      return pyJsonStr(k) + ": " + pyJsonStr(obj[k]);
    }).join(", ") + "}";
  }
  var stamp = md5Hex(
    "{" + pyJsonStr("atoms") + ": " + pyJsonFlat(atoms) + ", " +
    pyJsonStr("labels") + ": " + pyJsonFlat(labels) + ", " +
    pyJsonStr("molecules") + ": " + pyJsonFlat(molecules) + "}"
  ).slice(0, 8);

  /* ------------------------------------------------ tokenizer */
  var NUM_SRC = "\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+\\.\\d+|\\d+";
  var NUM_RE = new RegExp(NUM_SRC, "y");
  var NUM_FULL = new RegExp("^(?:" + NUM_SRC + ")$");
  var WORD_RE = /[A-Za-z]+(?:'[A-Za-z]+)?/y;

  /* Python's str.isspace set, exactly: JS \s would also take
   * U+FEFF, which the Python carries as a punctuation glyph. */
  var SPACE_CLASS = " \\t\\n\\v\\f\\r\\x1c\\x1d\\x1e\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
  var SPACE_RE = new RegExp("[" + SPACE_CLASS + "]");
  var STRIP_RE = new RegExp("^[" + SPACE_CLASS + "]+|[" + SPACE_CLASS + "]+$", "g");
  function pyStrip(s) { return s.replace(STRIP_RE, ""); }
  function tokenize(text) {
    var out = [];
    var i = 0;
    while (i < text.length) {
      var cp = text.codePointAt(i);
      var ch = String.fromCodePoint(cp);
      if (SPACE_RE.test(ch)) {
        var j = i;
        while (j < text.length && SPACE_RE.test(text[j])) j++;
        out.push(["space", text.slice(i, j)]);
        i = j;
      } else if (ch >= "0" && ch <= "9") {
        NUM_RE.lastIndex = i;
        var m = NUM_RE.exec(text);
        out.push(["num", m[0]]);
        i += m[0].length;
      } else if (/[\p{L}]/u.test(ch)) {
        WORD_RE.lastIndex = i;
        var w = WORD_RE.exec(text);
        if (w) {
          out.push(["word", w[0]]);
          i += w[0].length;
        } else {
          out.push(["punct", ch]);
          i += ch.length;
        }
      } else {
        out.push(["punct", ch]);
        i += ch.length;
      }
    }
    return out;
  }

  function isNameWord(w) {
    /* Rides whole by house law: ALL-CAPS, camelCase, digit-bearing. */
    if (/\d/.test(w)) return true;
    if (w.length > 1 && isUpperWord(w)) return true;
    for (var i = 1; i < w.length; i++) if (isUpperCh(w[i])) return true;
    return false;
  }

  /* --------------------------------------------------- render */
  function capFirst(w) { return w[0].toUpperCase() + w.slice(1); }
  function render(tokens) {
    var out = [];
    var sentenceStart = true;
    var prev = null;
    tokens.forEach(function (tok) {
      var kind = tok[0];
      var t = tok[1];
      if (kind === "lit" && t.length === 1 && !/[\p{L}\p{N}]/u.test(t)) {
        kind = "punct";
      }
      if (kind === "word" || kind === "lit" || kind === "num") {
        var word = t;
        if (kind === "word" && sentenceStart && word) word = capFirst(word);
        if (kind === "lit" && sentenceStart && t &&
            isLowerCh(t[0]) && /[\p{L}]/u.test(t[0])) word = capFirst(word);
        if (out.length && prev !== "open") out.push(" ");
        out.push(word);
        sentenceStart = false;
        prev = "word";
      } else {
        if (t === "(") {
          if (out.length) out.push(" ");
          out.push(t);
          prev = "open";
        } else if (t === ")") {
          out.push(t);
          prev = "word";
        } else if (".,;:!?".indexOf(t) >= 0) {
          out.push(t);
          prev = "punct";
          if (".!?".indexOf(t) >= 0) sentenceStart = true;
        } else {
          out.push(t);
          prev = "punct";
        }
      }
    });
    return pyStrip(out.join(""));
  }
  function canonical(text) {
    return render(tokenize(text).filter(function (t) { return t[0] !== "space"; }));
  }

  /* ------------------------------------------------- encoding */
  function fragFor(lw) {
    if (has(DOUBLE_WORDS, lw)) return DOUBLE_WORDS[lw];
    if (has(VARIANTS, lw)) return VARIANTS[lw][0] + "-" + VARIANTS[lw][1];
    if (has(BASE_WORDS, lw)) return BASE_WORDS[lw];
    if (has(atoms, lw)) return atoms[lw];
    if (has(molecules, lw)) return molecules[lw];
    return null;
  }
  function encodeWord(w, sentenceStart) {
    var lw = w.toLowerCase();
    var frag = null;
    if (!isNameWord(w)) {
      if (w === "i") {
        frag = has(atoms, lw) ? atoms[lw]
          : has(molecules, lw) ? molecules[lw] : null;
      } else {
        frag = fragFor(lw);
      }
    }
    if (frag === null) return "'" + w + "`";
    if (isUpperCh(w[0]) && !sentenceStart) return "^" + frag;
    return frag;
  }
  function encodeText(text) {
    var out = [];
    var sentenceStart = true;
    var lastParticle = false;
    tokenize(text).forEach(function (tok) {
      var kind = tok[0];
      var t = tok[1];
      if (kind === "space") return;
      if (kind === "word") {
        var frag = encodeWord(t, sentenceStart);
        out.push(frag);
        lastParticle = PARTICLE_SET.has(frag[frag.length - 1]) &&
          frag[0] !== "'";
        sentenceStart = false;
      } else if (kind === "num") {
        out.push("#" + t + "#");
        lastParticle = false;
        sentenceStart = false;
      } else {
        if ((PARTICLE_SET.has(t) && t !== "(" && t !== ")") || t === "^") {
          out.push("'" + t + "`");
          lastParticle = false;
        } else if (t === "'") {
          out.push("''`");
          lastParticle = false;
        } else if (t === "`") {
          out.push("'```");
          lastParticle = false;
        } else if (t === "-" && lastParticle) {
          out.push("'-`");
          lastParticle = false;
        } else {
          out.push(t);
          lastParticle = t === "(" || t === ")";
        }
        if (".!?".indexOf(t) >= 0) sentenceStart = true;
      }
    });
    return out.join("");
  }

  /* ------------------------------------------------- decoding */
  var CARRIED_PUNCT = new Set(
    ".,;:!?-–—\"“”‘’/\\|~%$&[]{}×÷±°§¶•…_".split(""));
  function parseStream(s) {
    var out = [];
    var i = 0;
    var capNext = false;
    function emitWord(w) {
      if (capNext && w) w = capFirst(w);
      capNext = false;
      out.push(["word", w]);
    }
    while (i < s.length) {
      var ch = s[i];
      if (ch === "^") {
        capNext = true;
        i += 1;
      } else if (ch === "#") {
        var j = s.indexOf("#", i + 1);
        if (j < 0) throw new Error("unclosed number bond at " + i);
        var digits = s.slice(i + 1, j);
        if (!NUM_FULL.test(digits)) {
          throw new Error("bad number " + JSON.stringify(digits) + " at " + i);
        }
        out.push(["num", digits]);
        capNext = false;
        i = j + 1;
      } else if (ch === "'") {
        var k = i + 1;
        var buf = [];
        while (true) {
          if (k >= s.length) throw new Error("unterminated literal");
          if (s[k] === "`") {
            if (k + 1 < s.length && s[k + 1] === "`") {
              buf.push("`");
              k += 2;
              continue;
            }
            break;
          }
          buf.push(s[k]);
          k += 1;
        }
        out.push(["lit", buf.join("")]);
        capNext = false;
        i = k + 1;
      } else if (ch >= "0" && ch <= "9") {
        if ("01234".indexOf(ch) >= 0) {
          var code2 = s.slice(i, i + 2);
          if (code2.length < 2 || !has(revMol, code2)) {
            throw new Error("unknown molecule " + JSON.stringify(code2));
          }
          emitWord(revMol[code2]);
          i += 2;
        } else {
          var code3 = s.slice(i, i + 3);
          if (code3.length < 3 || !has(revMol, code3)) {
            throw new Error("unknown molecule " + JSON.stringify(code3));
          }
          emitWord(revMol[code3]);
          i += 3;
        }
      } else if (PARTICLE_SET.has(ch)) {
        if (ch === "(" || ch === ")") {
          out.push(["punct", ch]);
          capNext = false;
          i += 1;
          continue;
        }
        if (ch === "@") {
          throw new Error("@ rides record furniture, not prose");
        }
        var two = s.slice(i, i + 2);
        if (has(DOUBLES, two)) {
          emitWord(DOUBLES[two]);
          i += 2;
          continue;
        }
        if (i + 2 < s.length && s[i + 1] === "-" &&
            SUFFIX_SET.has(s[i + 2]) &&
            has(REV_VARIANTS, ch + "|" + s[i + 2])) {
          emitWord(REV_VARIANTS[ch + "|" + s[i + 2]]);
          i += 3;
          continue;
        }
        emitWord(PARTICLE_CANON[ch]);
        i += 1;
      } else if (has(revAtoms, ch)) {
        emitWord(revAtoms[ch]);
        i += 1;
      } else if (CARRIED_PUNCT.has(ch)) {
        out.push(["punct", ch]);
        capNext = false;
        i += 1;
      } else if (ch.codePointAt(0) > 127) {
        out.push(["punct", ch]);
        capNext = false;
        i += 1;
      } else {
        throw new Error("unlawful glyph " + JSON.stringify(ch) + " at " + i);
      }
    }
    return out;
  }
  function decodeText(s) { return render(parseStream(s)); }

  /* -------------------------------------------------- records */
  function decodeRecord(block) {
    var lines = block.split("\n");
    if (!lines[0] || lines[0].indexOf("TM: tm-1") !== 0) {
      throw new Error("undeclared tiny record refused");
    }
    var m = /dict: ([0-9a-f]+)/.exec(lines[0]);
    if (!m || m[1] !== stamp) {
      throw new Error("stamp mismatch: record " +
        (m ? m[1] : "none") + " != dictionary " + stamp +
        "; refused whole");
    }
    var head = /^@(\S+) (\S+)$/.exec(lines[1] || "");
    if (!head) throw new Error("bad tiny record head");
    var rec = { id: head[1], label: has(revLabels, head[2]) ? revLabels[head[2]] : "" };
    lines.slice(2).forEach(function (line) {
      if (line.indexOf("T ") === 0) rec.title = decodeText(line.slice(2));
      else if (line.indexOf("S ") === 0) rec.source = decodeText(line.slice(2));
      else if (line.indexOf("B ") === 0) rec.body = decodeText(line.slice(2));
      else if (line.indexOf("D '") === 0) {
        rec.body = line.slice(3, -1).split("``").join("`");
        rec.dataBody = true;
      }
    });
    return rec;
  }

  /* ------------------------------------------------------ CRC */
  var CRC_TABLE = (function () {
    var table = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    return table;
  })();
  function crc32Hex(text) {
    var bytes = new TextEncoder().encode(text);
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, "0");
  }

  /* --------------------------------------- the marks feed road
   * The bench's lawful shape (Load 2 of the bench proof): the
   * prose rides the prose stream (topic as the title stream,
   * words as the body stream, judged canonically like all
   * library prose), and the reference line (day, colour, and
   * for the keeper the image) rides a data record's D: block,
   * carried whole and byte-exact. The feed's written time
   * rides the framing header line, byte-exact, beside the
   * dictionary stamp and a CRC-32 check of the store text
   * (the packed road's own integrity law, carried into the
   * text form). */
  var FEED_SOURCES = {
    house: "sphere-marks house feed",
    keeper: "sphere-marks keeper feed"
  };
  var FEED_HEADER = "SPHERE-MARKS-TM: tm-1";

  function refLine(mark, road) {
    var line = "day " + mark.day + " · color " + mark.color;
    if (road === "keeper") line += " · image " + mark.image;
    return line;
  }
  function encodeFeed(feed, road) {
    var src = FEED_SOURCES[road];
    var labelCode = labels["FACT"];
    var blocks = [];
    var seen = {};
    feed.marks.forEach(function (mark) {
      var base = "mark-" + mark.day;
      var n = (seen[base] || 0) + 1;
      seen[base] = n;
      var rid = n === 1 ? base : base + "-" + n;
      var prose = [
        "TM: tm-1 · dict: " + stamp,
        "@" + rid + " " + labelCode,
        "T " + encodeText(mark.topic),
        "S " + encodeText(src)
      ];
      if (road === "keeper") prose.push("B " + encodeText(mark.words));
      blocks.push(prose.join("\n"));
      var ref = refLine(mark, road);
      blocks.push([
        "TM: tm-1 · dict: " + stamp,
        "@" + rid + "-ref " + labelCode,
        "T " + encodeText("mark " + mark.day + " reference"),
        "S " + encodeText(src),
        "D '" + ref.split("`").join("``") + "`"
      ].join("\n"));
    });
    var store = blocks.length ? blocks.join("\n\n") + "\n" : "";
    var written = feed.writtenAt || "none";
    var header = FEED_HEADER + " · dict: " + stamp + " · road: " + road +
      " · writtenAt: " + written + " · check: " + crc32Hex(store);
    return header + "\n" + store;
  }

  function decodeFeed(text) {
    if (typeof text !== "string") {
      throw new Error("a packed marks feed is text; refused whole");
    }
    var nl = text.indexOf("\n");
    var header = nl < 0 ? text : text.slice(0, nl);
    var store = nl < 0 ? "" : text.slice(nl + 1);
    var m = /^SPHERE-MARKS-TM: tm-1 · dict: ([0-9a-f]+) · road: (house|keeper) · writtenAt: (\S+) · check: ([0-9a-f]{8})$/
      .exec(header);
    if (!m) throw new Error("not a packed marks feed; refused whole");
    if (m[1] !== stamp) {
      throw new Error("dictionary stamp " + m[1] +
        " != this dictionary " + stamp + "; refused whole");
    }
    if (crc32Hex(store) !== m[4]) {
      throw new Error("the packed feed's check does not hold; refused whole");
    }
    var road = m[2];
    var writtenAt = m[3] === "none" ? null : m[3];
    if (store === "") return { writtenAt: writtenAt, marks: [] };
    var body = store.endsWith("\n") ? store.slice(0, -1) : store;
    var blocks = body ? body.split("\n\n") : [];
    var prose = {};
    var refs = {};
    var order = [];
    blocks.map(decodeRecord).forEach(function (rec) {
      if (rec.id.slice(-4) === "-ref") refs[rec.id] = rec;
      else { prose[rec.id] = rec; order.push(rec.id); }
    });
    var marks = [];
    order.forEach(function (id) {
      var p = prose[id];
      var r = refs[id + "-ref"];
      if (!r || !r.dataBody) {
        throw new Error("a mark stands without its reference line; refused whole");
      }
      delete refs[id + "-ref"];
      var rm = road === "keeper"
        ? /^day (-?\d+) · color (\S+) · image ([\s\S]*)$/.exec(r.body)
        : /^day (-?\d+) · color (\S+)$/.exec(r.body);
      if (!rm) {
        throw new Error("the reference line does not parse; refused whole");
      }
      if (typeof p.title !== "string") {
        throw new Error("a mark stands without its topic; refused whole");
      }
      if (road === "keeper") {
        if (typeof p.body !== "string") {
          throw new Error("a keeper mark stands without its words; refused whole");
        }
        marks.push({
          day: parseInt(rm[1], 10), topic: p.title, words: p.body,
          image: rm[3], color: rm[2]
        });
      } else {
        marks.push({ day: parseInt(rm[1], 10), topic: p.title, color: rm[2] });
      }
    });
    if (Object.keys(refs).length) {
      throw new Error("a reference line stands without its mark; refused whole");
    }
    return { writtenAt: writtenAt, marks: marks };
  }

  return {
    stamp: stamp,
    version: "tm-1",
    encodeText: encodeText,
    decodeText: decodeText,
    canonical: canonical,
    decodeRecord: decodeRecord,
    crc32Hex: crc32Hex,
    encodeFeed: encodeFeed,
    decodeFeed: decodeFeed
  };
}


  var codec = createTinymarkCodec(TABLES, CONSTS, tinymarkMd5Hex);

  var api = {
    stamp: codec.stamp,
    version: codec.version,
    decodePacked: codec.decodeFeed,
    encodePacked: codec.encodeFeed,
    canonical: codec.canonical,
    _codec: codec
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.SphereMarksPacked = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
