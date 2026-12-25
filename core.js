/* core.js: đọc số tiếng Việt, đếm tiếng, chia cảnh, tính giờ, gợi ý cắt, xuất bảng và SRT. Không đụng DOM. MIT. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.KichBanCore = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- 1. Đọc số ---------- */
  const D = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const words = (o) => ({ linh: (o && o.linh) || 'linh', nghin: (o && o.nghin) || 'nghìn' });

  /** Hai chữ số cuối. lead: có phần trăm đứng trước nên cần "linh". */
  function tens(n, lead, W) {
    const c = Math.floor(n / 10), d = n % 10;
    if (c === 0) return d === 0 ? [] : lead ? [W.linh, D[d]] : [D[d]];
    const out = c === 1 ? ['mười'] : [D[c], 'mươi'];
    if (d === 0) return out;
    if (d === 1) out.push(c === 1 ? 'một' : 'mốt');
    else if (d === 4) out.push(c === 1 ? 'bốn' : 'tư');
    else if (d === 5) out.push('lăm');
    else out.push(D[d]);
    return out;
  }
  function group(n, lead, W) {
    const h = Math.floor(n / 100), r = n % 100;
    if (h === 0 && !lead) return tens(r, false, W);
    return [D[h], 'trăm'].concat(tens(r, true, W));
  }
  function below1e9(n, lead, W) {
    const parts = [[Math.floor(n / 1e6), 'triệu'], [Math.floor(n / 1e3) % 1000, W.nghin], [n % 1000, '']];
    let out = [], on = lead;
    for (const [g, name] of parts) {
      if (g === 0) continue;
      out = out.concat(group(g, on, W)); if (name) out.push(name); on = true;
    }
    return out;
  }
  /** Đọc số nguyên không âm, nhận chuỗi chữ số dài tùy ý. */
  function readInt(v, o) {
    const W = words(o); let s = String(v).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    if (!s || s === '0') return 'không';
    const chunks = []; while (s.length) { chunks.unshift(+s.slice(-9)); s = s.slice(0, -9); }
    let out = [];
    chunks.forEach((c, i) => {
      const ty = chunks.length - 1 - i; if (c === 0) return;
      out = out.concat(below1e9(c, i > 0, W)); for (let k = 0; k < ty; k++) out.push('tỷ');
    });
    return out.join(' ');
  }
  const readDigits = (s) => String(s).replace(/\D/g, '').split('').map((d) => D[+d]).join(' ');
  /** "1.500.000", "3,5", "3.5", "1,234,567" */
  function readNumber(s, o) {
    s = String(s); let m;
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) return readInt(s, o);
    if ((m = /^(\d{1,3}(?:\.\d{3})+),(\d+)$/.exec(s))) return readInt(m[1], o) + ' phẩy ' + frac(m[2], o);
    if (/^\d{1,3}(,\d{3}){2,}$/.test(s)) return readInt(s, o);
    if ((m = /^(\d+),(\d+)$/.exec(s))) return readInt(m[1], o) + ' phẩy ' + frac(m[2], o);
    if ((m = /^(\d+)\.(\d+)$/.exec(s))) return readInt(m[1], o) + ' chấm ' + frac(m[2], o);
    if (/^0\d+$/.test(s)) return readDigits(s);
    return readInt(s, o);
  }
  const frac = (f, o) => (f[0] === '0' || f.length > 2 ? readDigits(f) : readInt(f, o));

  /* ---------- 2. Từ điển nhỏ: đơn vị, chữ tắt, từ mượn ---------- */
  const UNIT = {
    '%': 'phần trăm', '‰': 'phần nghìn', 'đ': 'đồng', '₫': 'đồng', 'vnđ': 'đồng', 'vnd': 'đồng', 'k': 'nghìn', 'tr': 'triệu', 'triệu': 'triệu', 'tỷ': 'tỷ', 'tỉ': 'tỷ', 'nghìn': 'nghìn', 'ngàn': 'ngàn',
    'km²': 'ki lô mét vuông', 'km2': 'ki lô mét vuông', 'm²': 'mét vuông', 'm2': 'mét vuông', 'cm²': 'xăng ti mét vuông', 'cm2': 'xăng ti mét vuông', 'm³': 'mét khối', 'm3': 'mét khối', 'cm³': 'xăng ti mét khối',
    'km': 'ki lô mét', 'm': 'mét', 'dm': 'đề xi mét', 'cm': 'xăng ti mét', 'mm': 'mi li mét', 'ha': 'héc ta', 'kg': 'ki lô gam', 'g': 'gam', 'mg': 'mi li gam', 'l': 'lít', 'lít': 'lít', 'ml': 'mi li lít',
    '°c': 'độ xê', 'ºc': 'độ xê', '°': 'độ', 'h': 'giờ', 'p': 'phút', 'ph': 'phút', 's': 'giây', '$': 'đô la', 'usd': 'đô la Mỹ', '€': 'ơ rô', 'eur': 'ơ rô', 'w': 'oát', 'kw': 'ki lô oát', 'kwh': 'ki lô oát giờ', 'v': 'vôn', 'mah': 'mi li am pe giờ',
    'gb': 'ghi ga bai', 'mb': 'mê ga bai', 'tb': 'tê ra bai', 'hz': 'héc', 'khz': 'ki lô héc', 'fps': 'khung hình trên giây', 'px': 'píc xeo', 'mp': 'mê ga píc xeo', 'pn': 'phòng ngủ', 'wc': 'nhà vệ sinh', 'x': 'lần',
  };
  // Đơn vị đọc đúng cả khi không đứng sau số ("giá/kg").
  const UNIT_ALONE = ['km²', 'km2', 'm²', 'm2', 'cm²', 'm³', 'm3', 'km', 'cm', 'mm', 'kg', 'ml', 'vnđ', 'vnd', 'usd', 'kwh', 'kw'];
  const ABBR = {
    'TP.HCM': 'thành phố Hồ Chí Minh', 'TPHCM': 'thành phố Hồ Chí Minh', 'TP. HCM': 'thành phố Hồ Chí Minh', 'TP HCM': 'thành phố Hồ Chí Minh', 'HCM': 'Hồ Chí Minh', 'HN': 'Hà Nội', 'TP': 'thành phố', 'TP.': 'thành phố', 'Tp': 'thành phố', 'Tp.': 'thành phố',
    'TX.': 'thị xã', 'TT.': 'thị trấn', 'Q.': 'quận', 'P.': 'phường', 'H.': 'huyện', 'UBND': 'ủy ban nhân dân', 'HĐND': 'hội đồng nhân dân', 'NĐ': 'nghị định', 'CP': 'chính phủ', 'QĐ': 'quyết định', 'TT': 'thông tư',
    'THPT': 'trung học phổ thông', 'THCS': 'trung học cơ sở', 'ĐH': 'đại học', 'CĐ': 'cao đẳng', 'GD': 'giáo dục', 'ĐT': 'điện thoại', 'SĐT': 'số điện thoại', 'BĐS': 'bất động sản', 'CSKH': 'chăm sóc khách hàng', 'TNHH': 'trách nhiệm hữu hạn', 'CTCP': 'công ty cổ phần', 'Cty': 'công ty', 'KCN': 'khu công nghiệp', 'KĐT': 'khu đô thị',
    'BHXH': 'bảo hiểm xã hội', 'BHYT': 'bảo hiểm y tế', 'CCCD': 'căn cước công dân', 'CMND': 'chứng minh nhân dân', 'GTGT': 'giá trị gia tăng', 'VAT': 'vê a tê', 'VN': 'Việt Nam', 'VNĐ': 'Việt Nam đồng', 'VND': 'Việt Nam đồng', 'USD': 'đô la Mỹ', 'ATM': 'a tê mờ', 'TV': 'ti vi', 'WC': 'nhà vệ sinh', 'PN': 'phòng ngủ', 'NXB': 'nhà xuất bản', 'BS.': 'bác sĩ', 'TS.': 'tiến sĩ', 'ThS.': 'thạc sĩ', 'GS.': 'giáo sư', 'PGS.': 'phó giáo sư', 'KS.': 'kỹ sư', 'KTS.': 'kiến trúc sư',
    'v.v': 'vân vân', 'v.v.': 'vân vân', 'vv': 'vân vân', 'VD': 'ví dụ', 'Vd': 'ví dụ', 'vd': 'ví dụ', 'AI': 'ây ai', 'CEO': 'xi i ô', 'KOL': 'ca ô eo', 'KOC': 'ca ô xi', 'PR': 'pi a', 'IT': 'ai ti', 'QR': 'quy a', 'OK': 'ô kê', 'ok': 'ô kê', 'Ok': 'ô kê', 'USB': 'diu ét bi', 'PC': 'pi xi', 'DIY': 'đi ai goai', 'FAQ': 'ép ây kiu', 'SEO': 'xê o', 'VIP': 'víp', 'LED': 'lét', 'WiFi': 'oai phai', 'Wifi': 'oai phai', 'wifi': 'oai phai', 'vs': 'với',
  };
  // Từ mượn mà cách đếm nguyên âm bên dưới hay sai.
  const LOAN = { cafe: 2, facebook: 2, livestream: 2, homestay: 2, homepage: 2, tiktoker: 3, youtube: 2, youtuber: 3, zalo: 2, video: 3, clip: 1, create: 2, creator: 3, idea: 2, sale: 1, sales: 1, shopee: 2, app: 1, freelancer: 3, timeline: 2, makeup: 2, namecard: 2, moodboard: 2, voiceover: 3, wireless: 2, bluetooth: 2, handmade: 2, iphone: 2, ipad: 2, google: 2, chatgpt: 4, crush: 1, topic: 2, area: 3, blouse: 1, showroom: 2, storyboard: 3, caption: 2, resort: 2, capcut: 2, instagram: 3, reels: 1, reel: 1, shorts: 1, people: 2, business: 2, science: 2, league: 1, unique: 2 };
  const LETTER = { A: 'a', B: 'bê', C: 'xê', D: 'dê', Đ: 'đê', E: 'e', F: 'ép', G: 'gờ', H: 'hát', I: 'i', J: 'gi', K: 'ca', L: 'lờ', M: 'mờ', N: 'nờ', O: 'ô', P: 'pê', Q: 'quy', R: 'rờ', S: 'ét', T: 'tê', U: 'u', V: 'vê', W: 'vê kép', X: 'ích', Y: 'i', Z: 'dét' };
  const RHYME = new Set(('a ac ach ai ak am an ang anh ao ap at au ay e ec ech ek em en eng enh eo ep et eu i ia ic ich iec iem ien ieng iep iet ieu ik im in inh ip it iu o oa oac oach oai oam oan oang oanh oao oap oat oay oc oe oem oen oeo oet oi ok om on ong oong ooc op ot '
    + 'u ua uan uang uat uau uay uc ue uech uenh ui uk um un ung uo uoc uoi uom uon uong uop uot uou up ut uu uy uya uych uyen uyet uyn uynh uyp uyt uyu y ych yem yen yeng yet yeu ym yn ynh yp yt').split(' '));
  const ONSET = /^(ngh|ng|gh|gi|ch|kh|nh|ph|qu|th|tr|[bcdghklmnpqrstvx])?/;
  const bare = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  /** Một tiếng Việt hợp lệ (bỏ dấu thanh) hay không. */
  function isSyllable(w) {
    const b = bare(w); if (RHYME.has(b)) return true;
    const m = ONSET.exec(b)[0] || ''; if (!m) return false;
    if (RHYME.has(b.slice(m.length))) return true;
    return m.length > 1 && RHYME.has(b.slice(m.length - 1)) && /^(gi|qu)$/.test(m) ? true : m === 'gi' && (b === 'gi' || RHYME.has(b.slice(1)));
  }
  /** Ước lượng số tiếng khi người Việt đọc một từ mượn. */
  function loanCount(w) {
    const b = bare(w).replace(/[^a-z]/g, ''); if (!b) return 0; if (LOAN[b]) return LOAN[b];
    if (/s$/.test(b) && LOAN[b.slice(0, -1)]) return LOAN[b.slice(0, -1)];
    let s = b.replace(/([^aeiouy])es$/, (m, c) => (/[sxz]/.test(c) ? m : c)).replace(/([^aeiouyl])e$/, '$1').replace(/([aeiouy])le$/, '$1l').replace(/([^aeiouy])ed$/, (m, c) => (/[td]/.test(c) ? m : c + 'd'));
    let n = (s.match(/[aeiouy]+/g) || []).length; n += (s.match(/i[ao](?!n\b|us)|eo|iu/g) || []).length;
    return Math.max(1, n);
  }
  const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  const roman = (s) => { let n = 0; for (let i = 0; i < s.length; i++) { const a = ROMAN[s[i]], b = ROMAN[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };
  const ROMAN_AFTER = new Set(['kỷ', 'kỉ', 'chương', 'hội', 'phần', 'quý', 'lần', 'khóa', 'khoá', 'kỳ', 'hồi', 'tập', 'cấp', 'vua', 'thứ']);
  const DAY_CUE = new Set(['ngày', 'mùng', 'mồng', 'hôm', 'sáng', 'trưa', 'chiều', 'tối', 'đêm', 'từ', 'đến', 'tới', 'trước', 'sau', 'dịp', 'lễ', 'qua', 'nhật', 'hạn', 'nay', 'mai']);
  const RATIO_CUE = new Set(['khung', 'khổ', 'tỷ', 'tỉ', 'lệ', 'hình', 'chuẩn']);
  const FEAST = new Set(['8/3', '30/4', '1/5', '1/6', '27/7', '2/9', '10/10', '20/10', '20/11', '22/12', '24/12', '25/12', '14/2', '1/1', '10/3']);

  /* ---------- 3. Đọc một cụm không có khoảng trắng ---------- */
  const NUM = '(?:\\d{1,3}(?:\\.\\d{3})+(?!\\d)(?:,\\d+)?|\\d{1,3}(?:,\\d{3}){2,}(?!\\d)|\\d+[.,]\\d+|\\d+)';
  const RE = {
    dmy: /^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/, my: /^(\d{1,2})\/((?:19|20)\d{2})(?!\d)/, ab: /^(\d+)\/(\d+)(?![\d/])/,
    hm: /^(\d{1,2})(?:h|g|:)(\d{2})(?:[:p'](\d{2}))?(?![\d])/i, mixed: /^(\d+)(tr|triệu|tỷ|tỉ|k|m)(\d{1,3})(?![\d.,²³])/i, usd: new RegExp('^\\$(' + NUM + ')'), num: new RegExp('^' + NUM),
  };
  const month = (m) => (+m === 4 ? 'tư' : readInt(m)), dayOk = (d, m) => +d >= 1 && +d <= 31 && +m >= 1 && +m <= 12;
  const UNIT_KEYS = Object.keys(UNIT).sort((a, b) => b.length - a.length);

  /** Trả {read, n, kind}: chữ sẽ được đọc lên, số tiếng, loại. ctx: {prev, prevNum, dict, linh, nghin} */
  function readChunk(core, ctx) {
    ctx = ctx || {}; const o = ctx, out = []; let n = 0, kind = 'word', s = core;
    const say = (t, k, count) => { if (!t) return; out.push(t); n += count == null ? t.split(' ').length : count; if (k && (kind === 'word' || k === 'num')) kind = k; };
    const own = ctx.dict && ctx.dict[core.toLowerCase()];
    if (own) return { read: own, n: countPlain(own, o), kind: 'own' };
    const prev = (ctx.prev || '').toLowerCase();
    if (/^[IVXLC]+$/.test(core) && (ROMAN_AFTER.has(prev) || /^(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|XXII)$/.test(core))) { say(core === 'IV' && prev !== 'thứ' ? 'bốn' : core === 'I' && prev === 'thứ' ? 'nhất' : readInt(roman(core), o), 'num'); return { read: out.join(' '), n, kind }; }
    if (ctx.prevNum && UNIT[core.toLowerCase()]) { say(UNIT[core.toLowerCase()], 'abbr'); return { read: out.join(' '), n, kind }; }
    if (ABBR[core]) { say(ABBR[core], 'abbr'); return { read: out.join(' '), n, kind }; }
    let last = '', guard = 0;
    while (s && guard++ < 400) {
      let m;
      if (/^[-−]\d/.test(s) && !last) { say('âm', 'num'); s = s.slice(1); continue; }
      if (/^\d/.test(s)) {
        if ((m = RE.dmy.exec(s)) && dayOk(m[1], m[3])) { say(`${readInt(m[1], o)} tháng ${month(m[3])} năm ${m[4].length === 2 ? readInt(m[4], o) : readInt(m[4], o)}`, 'num'); s = s.slice(m[0].length); last = 'num'; continue; }
        if ((m = RE.my.exec(s)) && +m[1] >= 1 && +m[1] <= 12) { say(`${month(m[1])} năm ${readInt(m[2], o)}`, 'num'); s = s.slice(m[0].length); last = 'num'; continue; }
        if ((m = RE.ab.exec(s))) {
          const a = +m[1], b = +m[2], cue = DAY_CUE.has(prev) || last === 'to', key = a + '/' + b;
          if (key === '24/7' && !cue) say(`${readInt(a, o)} trên bảy`, 'num');
          else if (dayOk(a, b) && !RATIO_CUE.has(prev) && (cue || FEAST.has(key) || (a > 12 && a > b))) say(`${readInt(a, o)} tháng ${month(b)}`, 'num');
          else if (a < b && b <= 10 && !RATIO_CUE.has(prev)) say(`${readInt(a, o)} phần ${b === 4 ? 'tư' : readInt(b, o)}`, 'num');
          else say(`${readNumber(m[1], o)} trên ${readNumber(m[2], o)}`, 'num');
          s = s.slice(m[0].length); last = 'num'; continue;
        }
        if ((m = RE.hm.exec(s)) && +m[1] <= 24 && +m[2] < 60) { say(readInt(m[1], o) + ' giờ' + (+m[2] ? ' ' + readInt(m[2], o) : '') + (m[3] ? ' phút ' + readInt(m[3], o) + ' giây' : ''), 'num'); s = s.slice(m[0].length).replace(/^(ph|p|')(?![a-zà-ỹ])/i, () => { say('phút'); return ''; }); last = 'num'; continue; }
        if ((m = RE.mixed.exec(s)) && !(m[2].toLowerCase() === 'm' && /^[23]$/.test(m[3]))) { say(`${readInt(m[1], o)} ${UNIT[m[2].toLowerCase()]} ${readInt(m[3], o)}`, 'num'); s = s.slice(m[0].length); last = 'num'; continue; }
        m = RE.num.exec(s); const v = m[0], four = v === '4' && /^(tháng|thứ)$/.test(prev) && !last;
        say(four ? 'tư' : readNumber(v, o), 'num'); s = s.slice(v.length); last = 'num';
        const low = s.toLowerCase(), u = UNIT_KEYS.find((k) => low.startsWith(k) && !(/\p{L}$/u.test(k) && /^[\p{L}\p{M}²³]/u.test(low.slice(k.length))) && !(k === 'x' && /^x\d/.test(low)) && !(/\d$/.test(k) && /^\d/.test(low.slice(k.length))));
        if (u) { say(/^K(?!\p{L})/u.test(s) && /^[2468]$/.test(v) ? 'ca' : /^G(?!\p{L})/u.test(s) ? 'gờ' : u === 'k' && o.nghin ? o.nghin : UNIT[u], 'num'); s = s.slice(u.length); last = 'unit'; }
        continue;
      }
      if ((m = RE.usd.exec(s))) { say(readNumber(m[1], o) + ' đô la', 'num'); s = s.slice(m[0].length); last = 'unit'; continue; }
      if (last && (m = /^[-–—~→](?=[\d$])/.exec(s))) { say('đến'); s = s.slice(1); last = 'to'; continue; }
      if (last === 'num' && (m = /^[xX×*](?=\d)/.exec(s))) { say('nhân'); s = s.slice(1); last = 'mul'; continue; }
      if ((m = /^\/(?=.)/.exec(s))) { if (last === 'unit' || last === 'num') say('trên'); s = s.slice(1); last = 'per'; continue; }
      if ((m = /^[\p{L}\p{M}]+[²³]?/u.exec(s))) {
        let w = m[0], rest = s.slice(w.length); const lw = w.toLowerCase();
        const dot = rest[0] === '.' ? w + '.' : null;
        if (dot && ABBR[dot] && /[\p{L}\d]/u.test(rest[1] || '')) { say(ABBR[dot], 'abbr'); s = rest.slice(1); last = 'word'; continue; }
        if (/^m$|^km$|^cm$/.test(lw) && /^[23](?!\d)/.test(rest)) { w += rest[0]; rest = rest.slice(1); }
        const lu = w.toLowerCase();
        if (UNIT_ALONE.includes(lu) || (last === 'per' && UNIT[lu])) { say(UNIT[lu], 'abbr'); s = rest; last = 'unit'; continue; }
        else { const r = readWord(w); say(r.read, r.kind, r.n); }
        s = rest; last = 'word'; continue;
      }
      const c = s[0]; s = s.slice(1);
      if (c === '.' && last === 'word' && /^[\p{L}\d]/u.test(s)) { say('chấm', 'foreign'); continue; }
      if (c === '@' && last) { say('a còng', 'foreign'); continue; }
      if (c === '&') { say('và'); continue; }
      if (c === '+') { say('cộng', 'num'); last = last || 'plus'; continue; }
      if (c === '=') { say('bằng', 'num'); continue; }
      if (c === '%') { say('phần trăm', 'num'); last = 'unit'; continue; }
      if (c === '$') { say('đô la', 'num'); continue; }
      if (c === '°') { say('độ', 'num'); continue; }
      if (c === '-' || c === '–') last = 'word';
    }
    return { read: out.join(' '), n, kind: n ? kind : 'mute' };
  }
  function readWord(w) {
    const nfc = w.normalize('NFC');
    if (ABBR[nfc]) return { read: ABBR[nfc], n: ABBR[nfc].split(' ').length, kind: 'abbr' };
    const low = nfc.toLowerCase(), marked = bare(nfc) !== low;
    if (LOAN[low]) return { read: nfc, n: LOAN[low], kind: 'foreign' };
    if (nfc.length === 1) { const L = LETTER[nfc]; return L && !/[AEIOUY]/.test(nfc) ? { read: L, n: L.split(' ').length, kind: 'abbr' } : { read: nfc, n: 1, kind: 'word' }; }
    if (isSyllable(nfc)) return { read: nfc, n: 1, kind: 'word' };
    if (/^[A-ZĐ]{2,6}$/.test(nfc) && (!/[AEIOUY]/.test(nfc) || nfc.length <= 3)) { const r = [...nfc].map((c) => LETTER[c] || c).join(' '); return { read: r, n: r.split(' ').length, kind: 'abbr' }; }
    if (nfc.length <= 5 && !marked && !/[aeiouy]/i.test(nfc)) { const r = [...nfc.toUpperCase()].map((c) => LETTER[c] || c).join(' '); return { read: r, n: r.split(' ').length, kind: 'abbr' }; }
    const camel = nfc.replace(/([a-z])([A-Z])/g, '$1 $2').split(' '); // TikTok, CapCut
    if (camel.length > 1) return { read: nfc, n: camel.reduce((a, c) => a + (isSyllable(c) ? 1 : loanCount(c)), 0), kind: 'foreign' };
    if (marked) return { read: nfc, n: Math.max(1, (bare(nfc).match(/[aeiouy]+/g) || []).length), kind: 'word' };
    return { read: nfc, n: loanCount(nfc), kind: 'foreign' };
  }
  const countPlain = (t, o) => analyze(t, { linh: o && o.linh, nghin: o && o.nghin }).syl;

  /* ---------- 4. Tách lời đọc thành từng mục có số tiếng và nhịp nghỉ ----------
     Nhịp nghỉ tính bằng "tiếng": nghỉ 1 nhịp dài bằng thời gian đọc 1 tiếng, nên ai đọc nhanh thì nghỉ cũng ngắn lại. */
  const PAUSE = { comma: 1.2, colon: 1.5, dash: 1.2, stop: 2.5, line: 2, scene: 3 };
  const REST = /^\[\s*(?:nghỉ|nghi|dừng|pause)\s*(?:(\d+(?:[.,]\d+)?)\s*(ms|s|giây|giay)?)?\s*\]/i;
  const PHONE = /^(?:\(?\+84\)?(?:[ .-]?\d){9}|0(?:[ .-]?\d){9,10}|1[89]00(?:[ .-]?\d){4,6})(?![\d/])/;
  const SPACED = /^\d{1,3}(?: \d{3}){2,}(?![\d.,])/;
  const LEAD = /^["'“”‘’«»(<{•*_~|>]+|^[-–—](?=[^\d\s])/, TRAIL = /["'“”‘’»)}>*_~|.,;:!?…–—-]+$/;
  const pauseOf = (t) => (/[.!?…]/.test(t) ? PAUSE.stop : /:/.test(t) ? PAUSE.colon : /[,;]/.test(t) ? PAUSE.comma : /[–—-]/.test(t) ? PAUSE.dash : 0);

  function analyze(text, opts) {
    const o = opts || {}, items = []; let i = 0, sent = 0, lastWord = null, prev = '', prevNum = false;
    const push = (it) => { it.sent = sent; items.push(it); return it; };
    const rest = (b) => { if (lastWord && items[items.length - 1].kind !== 'rest') lastWord.p = Math.max(lastWord.p, b); };
    const endSent = () => { if (items.some((x) => x.sent === sent && x.n)) sent++; };
    while (i < text.length) {
      const ch = text[i];
      if (ch === '\n') { rest(PAUSE.line); endSent(); prev = ''; prevNum = false; i++; continue; }
      if (/\s/.test(ch)) { i++; continue; }
      const tail = text.slice(i, i + 400); let m;
      if (ch === '[' && (m = REST.exec(tail))) {
        let sec = m[1] ? parseFloat(m[1].replace(',', '.')) : 1; if (/^ms$/i.test(m[2] || '')) sec /= 1000;
        if (lastWord && items[items.length - 1] === lastWord) lastWord.p = 0;
        push({ s: i, e: i + m[0].length, n: 0, read: '', kind: 'rest', p: 0, rest: Math.min(60, sec) }); i += m[0].length; prev = ''; prevNum = false; continue;
      }
      if (ch === '[' && (m = /^\[[^\]\n]*\]/.exec(tail))) { push({ s: i, e: i + m[0].length, n: 0, read: '', kind: 'note', p: 0 }); i += m[0].length; continue; }
      const glued = i > 0 && /[\d.,]/.test(text[i - 1]);
      if (!glued && !RE.dmy.test(tail) && (m = PHONE.exec(tail))) {
        const d = m[0].replace(/[^\d+]/g, ''), read = (d[0] === '+' ? 'cộng ' : '') + readDigits(d), t = /^[)"'”.,;:!?…]*/.exec(tail.slice(m[0].length))[0];
        lastWord = push({ s: i, e: i + m[0].length + t.length, w: m[0], n: read.split(' ').length, read, kind: 'num', p: pauseOf(t) }); i = lastWord.e; prev = ''; prevNum = false; if (/[.!?…]/.test(t)) endSent(); continue;
      }
      if (!glued && (m = SPACED.exec(tail))) { const read = readInt(m[0], o); lastWord = push({ s: i, e: i + m[0].length, w: m[0], n: read.split(' ').length, read, kind: 'num', p: 0 }); i = lastWord.e; prevNum = true; continue; }
      const raw = /^\[?[^\s[]*/.exec(tail)[0], lead = (LEAD.exec(raw) || [''])[0]; let core = raw.slice(lead.length), t = '';
      const tm = TRAIL.exec(core); if (tm) { t = tm[0]; core = core.slice(0, -t.length); }
      // Dấu chấm thuộc về chữ tắt: "TP." "v.v." "Q."
      let own = 0; if (t[0] === '.' && ABBR[core + '.'] && (!/^[QPH]$/.test(core) || /^\s*\d/.test(tail.slice(raw.length)))) { core += '.'; t = t.slice(1); own = 1; }
      const it = { s: i, e: i + raw.length, w: core, n: 0, read: '', kind: 'mute', p: 0 };
      if (!core) {
        const nextNum = /^\s*[\d$]/.test(tail.slice(raw.length));
        if (/^[-–—~]$/.test(raw) && prevNum && nextNum) { it.w = raw; it.n = 1; it.read = 'đến'; it.kind = 'word'; prev = 'đến'; push(it); lastWord = it; i = it.e; prevNum = false; continue; }
        rest(pauseOf(raw)); if (/[.!?…]/.test(raw)) endSent(); push(it); i = it.e; continue;
      }
      if (/^[xX×]$/.test(core) && prevNum && /^\s*\d/.test(tail.slice(raw.length))) { it.n = 1; it.read = 'nhân'; it.kind = 'word'; }
      else Object.assign(it, readChunk(core, { prev, prevNum, dict: o.dict, linh: o.linh, nghin: o.nghin }));
      it.p = pauseOf(own && !t ? '' : t); push(it); i = it.e;
      if (it.n) { lastWord = it; prevNum = /\d$/.test(core); prev = core; } else { rest(it.p); it.p = 0; }
      if (/[.!?…]/.test(t) && !(own && t === '')) endSent();
    }
    let syl = 0; for (const x of items) syl += x.n;
    return { items, syl };
  }

  /* ---------- 5. Giờ ---------- */
  const RATE = { min: 1.5, max: 9, base: 4.4 };
  const clampRate = (r) => (Number.isFinite(+r) ? Math.min(RATE.max, Math.max(RATE.min, +r)) : RATE.base);
  /** Tính giờ từng tiếng. scenes: [{voice, fixed}]. Trả {total, syl, scenes:[{start, dur, voiceDur, syl, items:[{...,t0,t1}]}]} */
  function timeline(scenes, rate, opts) {
    const r = clampRate(rate), get = (opts && opts.analyze) || ((t) => analyze(t, opts)); let t = 0, syl = 0;
    const out = scenes.map((sc, si) => {
      const a = get(sc.voice || ''), start = t, items = []; let lastW = -1; a.items.forEach((x, k) => { if (x.n) lastW = k; });
      a.items.forEach((x, k) => {
        const t0 = t; t += x.kind === 'rest' ? x.rest : x.n / r; const t1 = t; let p = x.p;
        if (k === lastW) p = k < a.items.length - 1 && a.items.slice(k + 1).some((y) => y.kind === 'rest') ? p : si === scenes.length - 1 ? 0 : Math.max(p, PAUSE.scene);
        t += p / r; items.push(Object.assign({}, x, { t0, t1, p, scene: si, at: k }));
      });
      const voiceDur = t - start, fixed = Number(sc.fixed) > 0 ? Number(sc.fixed) : 0, dur = Math.max(voiceDur, fixed);
      t = start + dur; syl += a.syl;
      return { start, dur, voiceDur, fixed, short: fixed && voiceDur > fixed + 0.05 ? voiceDur - fixed : 0, syl: a.syl, items };
    });
    return { total: t, syl, rate: r, scenes: out };
  }
  const beats = (text, opts) => timeline([{ voice: text }], 2, opts).total * 2;
  /** Người dùng đọc đoạn mẫu hết `seconds` giây -> số tiếng mỗi giây. */
  function calibrate(text, seconds) {
    const b = beats(text), r = b / seconds;
    if (!(seconds > 0) || r > RATE.max) return { ok: false, why: 'fast' };
    if (r < RATE.min) return { ok: false, why: 'slow' };
    return { ok: true, rate: Math.round(r * 1000) / 1000 };
  }
  /** Mục đang được đọc ở giây t, và phần đã đọc (0..1) của mục đó. */
  function at(flat, t) {
    let lo = 0, hi = flat.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (flat[m].t0 <= t) { k = m; lo = m + 1; } else hi = m - 1; }
    if (k < 0) return { i: -1, f: 0 }; const x = flat[k]; return { i: k, f: x.t1 > x.t0 ? Math.min(1, (t - x.t0) / (x.t1 - x.t0)) : 1 };
  }
  /** Những gì kịp nói trong `sec` giây đầu, tới từng tiếng. cut: tiếng đã bắt đầu trước mốc. */
  function hook(tl, sec) {
    const out = []; let syl = 0;
    tl.scenes.forEach((sc) => sc.items.forEach((x) => { if (x.t0 >= sec - 1e-9 || !(x.n || x.kind === 'rest')) return; if (!x.n) return; const k = Math.min(x.n, Math.ceil((sec - x.t0) * tl.rate - 1e-6)); syl += k; out.push({ scene: x.scene, at: x.at, k, n: x.n, part: k / x.n }); }));
    return { syl, items: out };
  }
  /** Mốc `sec` rơi vào đâu: mục đầu tiên có phần nằm sau mốc, và phần trước mốc của nó. */
  const splitAt = (x, sec) => (x.t0 >= sec - 1e-9 ? 0 : x.t1 <= sec + 1e-9 ? 1 : x.n ? Math.min(1, Math.ceil((sec - x.t0) / (x.t1 - x.t0) * x.n - 1e-6) / x.n) : 1);

  /* ---------- 6. Gợi ý cắt ---------- */
  const LIGHT = new Set(('thì là mà và của những các một cách rất cũng đã đang sẽ được bị bởi vì nên cho với để như này kia đó đây thực sự vô cùng thật quá lắm có thể nói chung nhìn tất cả mọi luôn vẫn còn khi trong ngoài trên dưới tại về ra vào lên xuống từ đến nếu nhưng hoặc hay tuy rằng nhé nha ạ à ơi nhỉ đấy điều việc mình bạn chúng ta tôi em anh chị ai gì nào sao thế vậy biết cảm thấy muốn cần phải nhiều hơn chắc chắn hoàn toàn đúng chỉ').split(' '));
  function sentences(tl, scenes) {
    const out = [];
    tl.scenes.forEach((sc, si) => {
      const map = new Map(); sc.items.forEach((x) => { if (!map.has(x.sent)) map.set(x.sent, []); map.get(x.sent).push(x); });
      for (const list of map.values()) {
        const spoken = list.filter((x) => x.n); if (!spoken.length) continue;
        let n = 0, light = 0; spoken.forEach((x) => { n += x.n; if (x.kind === 'word' && LIGHT.has(String(x.w).toLowerCase())) light += x.n; });
        const a = list[0], z = list[list.length - 1], dur = list.reduce((s, x) => s + (x.t1 - x.t0) + x.p / tl.rate, 0), room = sc.dur - Math.max(sc.fixed, sc.voiceDur - dur);
        out.push({ scene: si, from: a.at, to: z.at, s: a.s, e: z.e, t0: a.t0, t1: z.t1, syl: n, dur, save: Math.max(0, Math.min(dur, room)), light: light / n, text: (scenes[si].voice || '').slice(a.s, z.e).trim() });
      }
    });
    return out;
  }
  /** Câu nên cắt trước: dài và nhiều từ đệm. Chừa 3 giây đầu. Chỉ gợi ý, không sửa lời. */
  function suggestCuts(tl, scenes, target, hookSec, most) {
    const over = tl.total - target; if (!(target > 0) || over <= 0.05) return [];
    const all = sentences(tl, scenes).filter((x) => x.t0 >= (hookSec == null ? 3 : hookSec) && x.save > 0.2);
    all.forEach((x) => { x.score = x.save * (0.45 + x.light); }); all.sort((a, b) => b.score - a.score);
    const pick = []; let got = 0; for (const x of all) { if (got >= over || pick.length >= (most || 5)) break; pick.push(x); got += x.save; }
    for (const x of pick.slice().sort((a, b) => a.save - b.save)) if (got - x.save >= over && pick.length > 1) { pick.splice(pick.indexOf(x), 1); got -= x.save; }
    return pick;
  }

  /* ---------- 7. Chia cảnh từ một khối chữ ---------- */
  const HEAD = /^\s*(?:#{1,4}\s+(.*)|#\s*(?=(?:cảnh|canh|scene)\b|\d)(.*)|((?:phân\s+)?cảnh|scene)\s*(\d+)\s*(?:[:.)–-]\s*(.*))?)$/iu;
  const FIELD = [[/^\s*(?:chữ(?: trên màn hình)?|chữ màn hình|text)\s*:\s*/iu, 'screen'], [/^\s*(?:hình(?: ảnh)?|quay|góc máy|visual)\s*:\s*/iu, 'shot'], [/^\s*(?:lời(?: đọc)?|voice|vo)\s*:\s*/iu, 'voice'], [/^\s*(?:thời lượng|giữ cảnh)\s*:\s*/iu, 'fixed']];
  const LIMIT = { chars: 60000, scenes: 300, scripts: 100, voices: 40, name: 120 };
  const blank = () => ({ title: '', voice: '', screen: '', shot: '', fixed: 0 });
  const secOf = (s) => { const m = /(\d+(?:[.,]\d+)?)/.exec(String(s)); const v = m ? parseFloat(m[1].replace(',', '.')) : 0; return v > 0 ? Math.min(3600, v) : 0; };
  const headOf = (line) => { const m = HEAD.exec(line); if (!m) return null; const raw = (m[1] != null ? m[1] : m[2] != null ? m[2] : m[5]) || ''; return raw.replace(/^(?:phân\s+)?(?:cảnh|canh|scene)?\s*\d+\s*(?:[:.)–-]\s*|$)/iu, '').trim(); };
  const isHead = (line) => HEAD.test(line);
  function parseScript(text) {
    const lines = String(text || '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').normalize('NFC').split('\n'), headed = lines.some(isHead);
    const scenes = []; let cur = null, tail = null;
    const close = () => { if (!cur) return; cur.voice = cur.voice.trim(); if (cur._head && !cur.voice && cur.title && !cur.shot && !cur.screen && !cur.fixed) { cur.voice = cur.title; cur.title = ''; } delete cur._head; if (cur.voice || cur.title || cur.screen || cur.shot || cur.fixed) scenes.push(cur); cur = null; tail = null; };
    for (const line of lines) {
      if (headed && isHead(line)) { close(); cur = blank(); cur._head = true; cur.title = headOf(line).slice(0, LIMIT.name); continue; }
      if (!line.trim()) { if (!headed) close(); tail = null; continue; }
      if (!cur) cur = blank();
      const f = FIELD.find(([re]) => re.test(line));
      if (f) { const v = line.replace(f[0], '').trim(); if (f[1] === 'fixed') { cur.fixed = secOf(v); tail = null; } else { cur[f[1]] += (cur[f[1]] ? '\n' : '') + v; tail = f[1]; } continue; }
      const key = tail && tail !== 'voice' && /^\s{2,}/.test(line) ? tail : 'voice'; cur[key] += (cur[key] ? '\n' : '') + line.trim();
    }
    close(); return scenes.slice(0, LIMIT.scenes);
  }
  function toText(script) {
    return script.scenes.map((s, i) => [`# Cảnh ${i + 1}${s.title ? ': ' + s.title : ''}`, s.fixed ? `Thời lượng: ${dec(s.fixed)}s` : '', s.shot ? 'Hình: ' + s.shot.replace(/\n/g, '\n  ') : '', s.screen ? 'Chữ: ' + s.screen.replace(/\n/g, '\n  ') : '', s.voice].filter(Boolean).join('\n')).join('\n\n') + '\n';
  }

  /* ---------- 8. Định dạng và xuất ---------- */
  const dec = (n, d) => { const v = Number(n) || 0; return (d == null ? String(Math.round(v * 100) / 100) : v.toFixed(d)).replace('.', ','); };
  const sec1 = (n) => dec(Math.round(n * 10) / 10, 1);
  const p2 = (n) => String(n).padStart(2, '0');
  const clock = (t) => { const s = Math.floor(t + 1e-6); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
  const clock1 = (t) => { const x = Math.round(t * 10); return `${Math.floor(x / 600)}:${p2(Math.floor((x % 600) / 10))},${x % 10}`; };
  const long = (t) => { const s = Math.round(t); return s <= 90 ? s + ' giây' : Math.floor(s / 60) + ' phút' + (s % 60 ? ` ${s % 60} giây` : ''); };
  function shotRows(script, tl) {
    const rows = [['Cảnh', 'Tên cảnh', 'Bắt đầu', 'Kết thúc', 'Thời lượng (giây)', 'Lời đọc', 'Chữ trên màn hình', 'Hình, góc máy', 'Số tiếng']];
    script.scenes.forEach((s, i) => { const x = tl.scenes[i]; rows.push([i + 1, s.title, clock1(x.start), clock1(x.start + x.dur), sec1(x.dur), s.voice, s.screen, s.shot, x.syl]); });
    rows.push(['', 'Cả video', clock1(0), clock1(tl.total), sec1(tl.total), '', '', '', tl.syl]); return rows;
  }
  const UNIT_WORD = new Set('triệu tỷ tỉ nghìn ngàn trăm đồng đô phần % km km² km2 m m² m2 cm mm kg g ml l lít ha mét giây phút giờ ngày tuần tháng năm tuổi người căn phòng tầng lần cái chiếc bước ký kilomet độ usd vnđ đ k tr pn'.split(' '));
  const NUM_HEAD = new Set('số ngày tháng năm thứ quận phường lúc hơn gần khoảng giá chỉ còn từ đến tới tầng cảnh'.split(' '));
  /** Có được xuống dòng giữa a và b không. Không tách số với đơn vị, ngày với tháng, số với số. */
  function glued(a, b) {
    const A = a.kind === 'num' || /\d/.test(a.w || ''), B = b.kind === 'num' || /\d/.test(b.w || '');
    if (a.p) return false; const bw = String(b.w || '').toLowerCase(), aw = String(a.w || '').toLowerCase();
    return A || (B && (NUM_HEAD.has(aw) || a.kind === 'abbr')) || (UNIT_WORD.has(aw) && a.kind === 'word' && a.afterNum && /^(đồng|vuông|khối|rưỡi|\/)/.test(bw));
  }
  const srtTime = (t) => { const ms = Math.max(0, Math.round(t * 1000)); return `${p2(Math.floor(ms / 36e5))}:${p2(Math.floor(ms / 6e4) % 60)}:${p2(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`; };
  function cues(script, tl, opts) {
    const max = (opts && opts.chars) || 22, per = (opts && opts.lines) || 2, out = [];
    tl.scenes.forEach((sc, si) => {
      const text = script.scenes[si].voice || '', by = new Map(); sc.items.forEach((x, k) => { if (!x.n) return; const y = Object.assign({}, x), q = sc.items[k - 1]; y.afterNum = !!q && q.kind === 'num'; if (!by.has(x.sent)) by.set(x.sent, []); by.get(x.sent).push(y); });
      for (const list of by.values()) {
        const parts = []; list.forEach((x, k) => { const w = text.slice(x.s, x.e).replace(/\s+/g, ' '); const g = parts[parts.length - 1]; if (k && glued(list[k - 1], x) && g.t.length + w.length < max) { g.t += ' ' + w; g.b = x; } else parts.push({ t: w, a: x, b: x }); });
        // Chia dòng bằng quy hoạch động: đều nhau, thích ngắt sau dấu phẩy.
        const N = parts.length, best = Array(N + 1).fill(Infinity), from = Array(N + 1).fill(0); best[0] = 0;
        for (let j = 1; j <= N; j++) { let len = -1; for (let i = j - 1; i >= 0; i--) { len += parts[i].t.length + 1; if (len > max && i < j - 1) break; const slack = Math.max(0, max - len), c = best[i] + (j === N ? slack * 0.4 : slack) ** 2 + (j < N && parts[j - 1].b.p ? -max * 2 : 0) + (N > 2 && i === j - 1 && len < 7 ? max * max : 0) + max; if (c < best[j]) { best[j] = c; from[j] = i; } } }
        const lines = []; for (let j = N; j > 0; j = from[j]) lines.unshift(parts.slice(from[j], j));
        for (let i = 0; i < lines.length; i += per) { const g = lines.slice(i, i + per), a = g[0][0].a, z = g[g.length - 1].slice(-1)[0].b; out.push({ start: a.t0, end: z.t1 + Math.min(0.35, z.p / tl.rate), text: g.map((l) => l.map((q) => q.t).join(' ')).join('\n') }); }
      }
    });
    out.forEach((c, i) => { const lim = i + 1 < out.length ? out[i + 1].start : Infinity; c.end = Math.min(lim, Math.max(c.end, c.start + 0.8)); });
    return out;
  }
  const toSrt = (list) => list.map((c, i) => `${i + 1}\r\n${srtTime(c.start)} --> ${srtTime(c.end)}\r\n${c.text.replace(/\n/g, '\r\n')}\r\n`).join('\r\n');

  /* ---------- 9. Dữ liệu ---------- */
  let seq = 0; const uid = (p) => p + Date.now().toString(36) + (seq++).toString(36);
  const scene = (o) => Object.assign({ id: uid('c') }, blank(), o);
  const PASSAGE = 'Sáng nay trời mát. Tôi mở cửa sổ, pha một ấm trà nhỏ rồi ngồi xuống bàn viết. Ngoài ngõ có tiếng xe đạp lăn qua, tiếng chổi quét lá và tiếng ai đó gọi nhau đi chợ. Hôm nay tôi sẽ kể cho bạn nghe một câu chuyện ngắn.';
  const VOICES = [{ id: 'cham', name: 'Đọc chậm', rate: 3.6 }, { id: 'vua', name: 'Đọc vừa', rate: 4.4 }, { id: 'nhanh', name: 'Đọc nhanh', rate: 5.4 }];
  const S = (title, voice, screen, shot, fixed) => ({ title, voice, screen, shot, fixed: fixed || 0 });
  const TEMPLATES = [
    { id: 'ban-hang', name: 'Bán hàng', target: 30, note: 'Bình nước gấp gọn', scenes: [
      S('Mở bằng cái khó', 'Túi lúc nào cũng chật vì một cái bình nước? Gấp nó lại đi.', 'Bình nước gấp được', 'Cận tay nhét bình thường vào túi, kẹt khóa kéo.'),
      S('Cho thấy ngay', 'Cái này đầy nước thì đựng 600ml, uống xong ấn xuống chỉ còn dày 4cm. Bỏ vừa ngăn trước ba lô.', '600ml, gấp còn 4cm', 'Quay ngang mặt bàn. Ấn bình xuống một nhịp, đặt cạnh thước.'),
      S('Lý do tin', 'Mình đã mang nó đi làm suốt 45 ngày. Nắp vặn chắc, để nằm không rỉ. Thật sự thì đây cũng là một trong những điều mà mình cảm thấy rất thích ở nó khi phải mang đi cả ngày.', 'Đã dùng 45 ngày', 'Lật ngược bình đầy nước trên tờ giấy, giấy vẫn khô.'),
      S('Giá và lời gọi', 'Giá 189.000đ, tặng kèm móc treo đến hết 30/4. Có 3 màu: xanh, xám và trắng. Bấm vào giỏ hàng bên dưới nhé.', '189.000đ, tặng móc treo', 'Bình treo bên hông ba lô, người mẫu đi ra khỏi khung.') ] },
    { id: 'bat-dong-san', name: 'Giới thiệu bất động sản', target: 60, note: 'Căn hộ hai phòng ngủ', scenes: [
      S('Con số trước', 'Căn hộ 68m², hai phòng ngủ, tầng 9, nhận nhà cuối năm nay. Mình đi một vòng, bạn xem thử có hợp không.', '68m², 2 phòng ngủ', 'Mở cửa chính, máy đi theo vào phòng khách.'),
      S('Phòng khách và bếp', 'Phòng khách rộng 5,2m, đủ kê ghế dài và một bàn ăn sáu người. Bếp nằm sát cửa sổ nên nấu xong là hết mùi. Ban công quay hướng Đông Nam, trưa không bị nắng gắt.', 'Phòng khách rộng 5,2m', 'Máy ngang tầm mắt, lia chậm từ cửa vào tới bếp.'),
      S('Phòng ngủ', 'Phòng ngủ lớn đón nắng sáng, có chỗ kê bàn làm việc. Phòng nhỏ 9m², vừa một giường và một tủ. Cả hai phòng đều có cửa sổ mở ra ngoài trời.', 'Hai phòng đều có cửa sổ', 'Kéo rèm phòng ngủ lớn. Cắt sang phòng nhỏ.'),
      S('Đi lại', 'Từ sảnh đi bộ 400m tới trường tiểu học, 7 phút tới chợ. Buổi sáng ra trục chính không phải qua ngã tư nào.', 'Trường học 400m', 'Bước ra sảnh, quay đường dạo bộ. Chèn bản đồ.'),
      S('Nói rõ tiền', 'Giá bán 2,85 tỷ, đã gồm thuế. Trả trước 30%, phần còn lại chia 24 tháng. Phí quản lý 12.000đ/m² mỗi tháng.', '2,85 tỷ, trả trước 30%', 'Bảng giá đặt trên bàn, ngón tay chỉ từng dòng.'),
      S('Hẹn xem', 'Nhà mở cửa cho xem từ 8h30 đến 17h, cả thứ bảy. Nhắn giờ bạn rảnh, mình giữ chỗ.', 'Xem nhà 8h30 đến 17h', 'Đóng cửa căn hộ, giữ hình 2 giây.') ] },
    { id: 'review', name: 'Đánh giá sản phẩm', target: 30, note: 'Đèn bàn dùng một tháng', scenes: [
      S('Kết luận trước', 'Mình trả lại cái đèn bàn này. Nhưng có thể bạn vẫn nên mua.', 'Trả lại. Vì sao?', 'Đặt đèn vào hộp, ngẩng lên nhìn máy.'),
      S('Điểm được', 'Ánh sáng đều, đọc sách hai tiếng không mỏi mắt. Cổ đèn xoay được 180 độ, chỉnh bằng một tay.', 'Sáng đều, xoay 180 độ', 'Quay từ trên xuống trang sách. Xoay cổ đèn.'),
      S('Điểm chưa được', 'Chân đèn nhẹ quá, đụng vào là đổ. Nút bấm nằm phía sau, tối nào mình cũng phải mò. [nghỉ 1s] Và dây chỉ dài 1,2m.', 'Dây 1,2m', 'Đẩy nhẹ cho đèn nghiêng. Tay mò nút phía sau.'),
      S('Ai nên mua', 'Bàn nhỏ, có ổ cắm sát bên thì hợp. Bàn rộng thì nên tìm loại kẹp cạnh bàn.', 'Hợp bàn nhỏ', 'Chia đôi khung hình: bàn nhỏ, bàn lớn.'),
      S('Hỏi lại', 'Bạn đang dùng đèn nào? Viết xuống dưới, tháng sau mình thử tiếp.', 'Bạn dùng đèn nào?', 'Tắt đèn, màn hình tối theo.') ] },
    { id: 'ke-chuyen', name: 'Kể chuyện', target: 60, note: 'Chiếc xe đạp của ông', scenes: [
      S('Vào giữa chuyện', 'Ông bán chiếc xe đạp vào đúng ngày tôi biết đi xe. Tôi giận ông suốt cả mùa hè.', '', 'Bánh xe quay chậm trong nắng xiên.'),
      S('Quay lại', 'Năm đó tôi 6 tuổi. Mỗi chiều ông chạy sau yên xe, tay giữ, miệng đếm. Một, hai, ba. Rồi ông buông.', 'Năm tôi 6 tuổi', 'Bàn tay già đặt trên yên. Chân trẻ con đạp trượt.'),
      S('Chỗ ngã', 'Tôi ngã 11 lần. Lần nào ông cũng hỏi một câu giống nhau: con có muốn dừng không? [nghỉ 1,5s] Tôi lắc đầu.', '', 'Đầu gối trầy, bàn tay phủi cát.'),
      S('Bước ngoặt', 'Chiều thứ mười hai, tôi đạp được một vòng sân. Quay lại khoe thì thấy ông đang đứng nói chuyện với một người lạ. Người đó dắt xe đi.', '', 'Từ sau vai cậu bé: cổng mở, xe khuất dần.'),
      S('Vỡ lẽ', 'Mãi sau này mẹ mới kể. Ông bán xe để đóng tiền học cho tôi. Ông chỉ chờ tôi biết đi, để tôi kịp nhớ cảm giác ấy. Suốt mùa đông năm đó, ông đi bộ ra chợ mỗi sáng, và nói là đi cho khỏe chân.', '', 'Cuốn vở cũ, tờ biên lai kẹp bên trong.'),
      S('Khép lại', 'Hôm qua tôi mua lại một chiếc giống hệt. Tôi giữ yên xe cho con gái, và đếm. Một, hai, ba.', '', 'Bàn tay người cha đặt lên yên. Giữ hình.', 9) ] },
  ];
  const fromTemplate = (t, extra) => Object.assign({ id: uid('k'), name: t.name + ': ' + t.note, target: t.target, voice: 'vua', scenes: t.scenes.map(scene) }, extra);
  const emptyScript = (n) => ({ id: uid('k'), name: n || 'Kịch bản chưa đặt tên', target: 30, voice: 'vua', scenes: [scene()] });
  function fresh() { const s = fromTemplate(TEMPLATES[0], { sample: true }); return { v: 1, app: 'kich-ban-giay', scripts: [s], active: s.id, voices: [], dict: {}, num: 'linh', prompt: { size: 1, mirror: false, light: false, trim: 1 } }; }
  /** Dựng lại dữ liệu từ tệp hoặc bộ nhớ, bỏ mọi thứ sai kiểu. Trả null khi không dùng được. */
  function clean(o) {
    if (!o || typeof o !== 'object' || o.app !== 'kich-ban-giay' || !Array.isArray(o.scripts)) return null;
    const str = (v, n) => (typeof v === 'string' ? v.normalize('NFC').slice(0, n) : ''), num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
    const ids = new Set(), id = (v, p) => { const k = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !ids.has(v) ? v : uid(p); ids.add(k); return k; };
    const voices = (Array.isArray(o.voices) ? o.voices : []).filter((v) => v && Number.isFinite(v.rate)).slice(0, LIMIT.voices).map((v) => ({ id: id(v.id, 'g'), name: str(v.name, 60) || 'Giọng', rate: clampRate(v.rate), own: true }));
    const known = new Set(VOICES.map((v) => v.id).concat(voices.map((v) => v.id)));
    const scripts = o.scripts.filter((s) => s && typeof s === 'object').slice(0, LIMIT.scripts).map((s) => ({ id: id(s.id, 'k'), name: str(s.name, LIMIT.name) || 'Kịch bản', target: num(s.target, 1, 3600, 30), voice: known.has(s.voice) ? s.voice : 'vua', sample: s.sample === true || undefined,
      scenes: ((Array.isArray(s.scenes) ? s.scenes : []).filter((c) => c && typeof c === 'object').slice(0, LIMIT.scenes).map((c) => ({ id: id(c.id, 'c'), title: str(c.title, LIMIT.name), voice: str(c.voice, LIMIT.chars), screen: str(c.screen, 2000), shot: str(c.shot, 2000), fixed: num(c.fixed, 0, 3600, 0) }))) }));
    if (!scripts.length) return null; scripts.forEach((s) => { if (!s.scenes.length) s.scenes.push(scene()); });
    const dict = {}; if (o.dict && typeof o.dict === 'object') Object.keys(o.dict).slice(0, 500).forEach((k) => { const v = str(o.dict[k], 120).trim(); if (v && k.length <= 60 && k !== '__proto__') dict[k.normalize('NFC').toLowerCase()] = v; });
    const P = o.prompt && typeof o.prompt === 'object' ? o.prompt : {};
    return { v: 1, app: 'kich-ban-giay', scripts, active: scripts.some((s) => s.id === o.active) ? o.active : scripts[0].id, voices, dict, num: o.num === 'lẻ' ? 'lẻ' : 'linh', prompt: { size: num(P.size, 0.6, 2, 1), mirror: P.mirror === true, light: P.light === true, trim: num(P.trim, 0.5, 1.6, 1) } };
  }
  const numWords = (st) => (st.num === 'lẻ' ? { linh: 'lẻ', nghin: 'ngàn' } : { linh: 'linh', nghin: 'nghìn' });

  return { readInt, readDigits, readNumber, readChunk, isSyllable, loanCount, analyze, timeline, beats, calibrate, at, hook, splitAt, sentences, suggestCuts, parseScript, isHead, toText, shotRows, cues, toSrt, srtTime, dec, sec1, clock, clock1, long, secOf, clean, fresh, emptyScript, fromTemplate, scene, blank, uid, clampRate, numWords, PASSAGE, VOICES, TEMPLATES, PAUSE, RATE, LIMIT };
});
