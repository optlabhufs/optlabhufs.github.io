/* 모든 페이지가 같이 쓰는 스크립트.
 *  - 상단 메뉴·하단 문구를 만든다 (메뉴를 바꾸려면 아래 NAV 만 고치면 된다)
 *  - content/ 안의 마크다운(.md)을 읽어 화면에 그린다
 *  - 글을 고칠 때는 이 파일이 아니라 content/*.md 를 고친다 (README.md 참고)
 */
(function () {
  // ───────── 사이트 정보 ─────────
  var NAV = [
    ['index.html', 'Home'],
    ['members.html', 'Members'],
    ['publications.html', 'Publications'],
    ['research.html', 'Research'],
    ['awards.html', 'Awards'],
    ['album.html', 'Album'],
    ['contact.html', 'Contact'],
  ];
  var SITE = {
    title: 'Optimization Lab @HUFS',
    deptName: 'Dept. of Industrial & Management Engineering',
    deptUrl: 'https://ime.hufs.ac.kr/ime/index.do',
    univName: 'Hankuk University of Foreign Studies',
    univUrl: 'https://www.hufs.ac.kr/hufs/index.do',
    repo: 'optlabhufs/optlabhufs.github.io',   // 하단 'Last updated' 날짜를 가져올 저장소 (이름이 바뀌면 여기도 수정)
  };


  // 하단 'Last updated': 저장소의 가장 최근 커밋 날짜(GitHub 공개 API). 못 가져오면 그냥 숨긴다.
  function lastUpdated() {
    var el = document.getElementById('last-updated');
    if (!el) return;
    function show(iso) {
      var d = new Date(iso);
      if (isNaN(d)) return;
      var z = function (n) { return (n < 10 ? '0' : '') + n; };
      el.textContent = 'Last updated ' + d.getFullYear() + '.' + z(d.getMonth() + 1) + '.' + z(d.getDate());
      el.hidden = false;
    }
    var key = 'lastUpdated';
    try { var c = JSON.parse(sessionStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < 600000) return show(c.d); } catch (e) {}
    fetch('https://api.github.com/repos/' + SITE.repo + '/commits?per_page=1')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (j) {
        var d = j[0].commit.committer.date;
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
        show(d);
      }).catch(function () {});
  }

  // ───────── 작은 도구 ─────────
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripComments(src) { return src.replace(/<!--[\s\S]*?-->/g, ''); }
  function inline(s) { return marked.parseInline(s); }

  // ───────── 연구실 구성원 이름 자동 굵게 ─────────
  //   한글 이름: students.md / alumni.md 표의 Name 칸.  영문 이름: members/names.md 의 '- 한글 | English'.
  var namesRx = null;
  function loadNames() {
    if (namesRx) return namesRx;
    function tableNames(t) {
      var out = [];
      stripComments(t).split('\n').forEach(function (l) {
        var m = l.match(/^\|\s*([^|]+?)\s*\|/);
        if (m && m[1] !== 'Name' && !/^[-:\s]+$/.test(m[1])) out.push(m[1]);
      });
      return out;
    }
    function tryLoad(p) { return loadText(p).catch(function () { return ''; }); }
    namesRx = Promise.all([tryLoad('content/members/students.md'), tryLoad('content/members/alumni.md'),
                           tryLoad('content/members/professor.md'), tryLoad('content/members/names.md')]).then(function (r) {
      var members = tableNames(r[0]).concat(tableNames(r[1]));
      var prof = (stripComments(r[2]).match(/^##\s+(.+)$/m) || [])[1] || '';
      prof = prof.replace(/,\s*Ph\.?D\.?/i, '').trim();
      var words = [];
      stripComments(r[3]).split('\n').forEach(function (l) {
        var m = l.match(/^-\s*(.+?)\s*\|\s*(.+?)\s*$/);
        if (!m) return;
        if (members.indexOf(m[1]) >= 0 || (prof && m[2] === prof)) { words.push(m[1]); words.push(m[2]); }
      });
      members.forEach(function (n) { words.push(n); });
      if (prof) words.push(prof);
      words = words.filter(function (w, i) { return w && words.indexOf(w) === i; })
        .sort(function (a, b) { return b.length - a.length; })
        .map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
      return words.length ? new RegExp('(' + words.join('|') + ')', 'g') : null;
    });
    return namesRx;
  }
  function boldNames(el, rx) {
    if (!rx) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      if (t.parentNode.closest('strong, a, script, style')) return;
      rx.lastIndex = 0;
      if (!rx.test(t.nodeValue)) return;
      rx.lastIndex = 0;
      var frag = document.createDocumentFragment(), last = 0, m, v = t.nodeValue;
      while ((m = rx.exec(v))) {
        frag.appendChild(document.createTextNode(v.slice(last, m.index)));
        var b = document.createElement('strong'); b.textContent = m[0]; frag.appendChild(b);
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(v.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
  }
  function loadText(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' (' + r.status + ')');
      return r.text();
    });
  }
  function fail(root, e) {
    root.innerHTML = '<p class="err">' + esc(e.message) + ' 을(를) 불러오지 못했습니다.<br>컴퓨터에서 볼 때는 파일을 더블클릭하지 말고 <code>python3 -m http.server</code> 로 여세요.</p>';
  }

  // ───────── 상단·하단 ─────────
  function chrome() {
    var here = location.pathname.split('/').pop() || 'index.html';
    var links = NAV.map(function (n) {
      return '<a href="' + n[0] + '"' + (n[0] === here ? ' aria-current="page"' : '') + '>' + n[1] + '</a>';
    }).join('');
    document.body.insertAdjacentHTML('afterbegin',
      '<header class="bar"><div class="wrap bar-in"><a class="brand" href="index.html"><img src="images/logo.png" alt="">' +
      esc(SITE.title) + '</a><nav>' + links + '</nav></div></header>');
    document.body.insertAdjacentHTML('beforeend',
      '<footer class="foot"><div class="wrap foot-in"><span>Optimization Lab · <a href="' + SITE.deptUrl + '" target="_blank" rel="noopener">' +
      esc(SITE.deptName) + '</a>, <a href="' + SITE.univUrl + '" target="_blank" rel="noopener">' + esc(SITE.univName) + '</a></span>' +
      '<span id="last-updated" hidden></span></div></footer>');
    lastUpdated();
  }

  // ───────── 마크다운 -> 화면 ─────────
  // '- 라벨 | 내용' 줄만 모인 목록은 '왼쪽 라벨 + 오른쪽 내용' 줄 목록으로 바꾼다.
  function toRows(root) {
    root.querySelectorAll('ul').forEach(function (ul) {
      var lis = Array.prototype.slice.call(ul.children);
      if (!lis.length || !lis.every(function (li) { return li.innerHTML.indexOf(' | ') > 0; })) return;
      var maxLab = 0;
      var html = lis.map(function (li) {
        var h = li.innerHTML, i = h.indexOf(' | ');
        var lab = h.slice(0, i), val = h.slice(i + 3);
        maxLab = Math.max(maxLab, li.textContent.slice(0, li.textContent.indexOf(' | ')).length);
        return '<div class="row"><div class="lab">' + lab + '</div><div class="val">' + val + '</div></div>';
      }).join('');
      var div = document.createElement('div');
      div.className = 'rows' + (maxLab <= 10 ? ' narrow' : '');
      div.innerHTML = html;
      ul.replaceWith(div);
    });
  }
  // 머리글이 'Name | Role | Period | …' 인 표는 구성원 줄로 보여 준다(왼쪽 이름·역할·기간, 오른쪽 나머지 항목).
  function toMembers(root) {
    root.querySelectorAll('table').forEach(function (t) {
      var heads = Array.prototype.map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
      if (heads.slice(0, 3).join('|') !== 'Name|Role|Period') return;
      var out = '';
      t.querySelectorAll('tbody tr').forEach(function (tr) {
        var c = Array.prototype.map.call(tr.children, function (td) { return td.innerHTML; });
        var grid = '';
        for (var i = 3; i < c.length; i++) grid += '<div class="lab">' + esc(heads[i]) + '</div><div>' + c[i] + '</div>';
        out += '<div class="mrow"><div class="m-left"><div class="m-name">' + c[0] + '</div><div class="m-sub">' + c[1] + ' · ' + c[2] + '</div></div><div class="m-grid">' + grid + '</div></div>';
      });
      var box = document.createElement('div');
      box.className = 'members-list';
      box.innerHTML = out;
      t.replaceWith(box);
    });
  }
  function enhance(root) {
    toRows(root);
    toMembers(root);
    root.querySelectorAll('table').forEach(function (t) {
      var w = document.createElement('div');
      w.className = 'tbl';
      t.replaceWith(w);
      w.appendChild(t);
    });
    root.querySelectorAll('a[href^="http"]').forEach(function (a) { a.target = '_blank'; a.rel = 'noopener'; });
  }
  // 제목(##) 옆에 바로 아래 표의 줄 수를 붙인다. 표가 없으면 0.
  function addCounts(root) {
    root.querySelectorAll('h2').forEach(function (h) {
      var n = 0, el = h.nextElementSibling;
      while (el && el.tagName !== 'H2') {
        var t = el.matches('.tbl') ? el.querySelector('table') : null;
        if (t) n = t.querySelectorAll('tbody tr').length;
        if (el.matches('.members-list')) n = el.querySelectorAll('.mrow').length;
        el = el.nextElementSibling;
      }
      h.insertAdjacentHTML('beforeend', '<span class="count">' + n + '</span>');
    });
  }
  // ## 제목마다 한 덩어리(section)로 묶는다.
  function sectionize(root) {
    var kids = Array.prototype.slice.call(root.childNodes), frag = document.createDocumentFragment(), cur = null;
    kids.forEach(function (n) {
      if (n.nodeType === 1 && n.tagName === 'H2') {
        cur = document.createElement('section');
        cur.className = 'blk';
        frag.appendChild(cur);
      }
      (cur || frag).appendChild(n);
    });
    root.innerHTML = '';
    root.appendChild(frag);
  }
  // ## 제목 하나가 탭 하나가 되게 한다.
  function makeTabs(root) {
    var secs = Array.prototype.slice.call(root.querySelectorAll('section.blk'));
    if (secs.length < 2) return;
    var bar = document.createElement('div');
    bar.className = 'tabs';
    bar.setAttribute('role', 'tablist');
    secs.forEach(function (s, i) {
      var h = s.querySelector('h2');
      if (!h) return;
      var label = h.textContent.replace(/\d+$/, '').trim() + ' (' + s.querySelectorAll('.row, tbody tr').length + ')';
      h.hidden = true;
      s.style.paddingTop = '12px';
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { pick(i); });
      bar.appendChild(b);
    });
    function pick(k) {
      secs.forEach(function (s, i) { s.hidden = i !== k; });
      Array.prototype.forEach.call(bar.children, function (b, i) { b.setAttribute('aria-selected', i === k ? 'true' : 'false'); });
    }
    root.insertBefore(bar, root.firstChild);
    pick(0);
  }
  // 제목 바로 아래에 '사진 한 줄' + '라벨 | 내용' 목록이 오면 사진을 왼쪽에 둔다(교수님 소개).
  function profileLayout(root) {
    root.querySelectorAll('section.blk').forEach(function (sec) {
      var h = sec.querySelector('h2'), pic = h && h.nextElementSibling;
      if (!pic || pic.tagName !== 'P' || pic.children.length !== 1 || pic.firstElementChild.tagName !== 'IMG') return;
      var rows = pic.nextElementSibling;
      if (!rows || !rows.matches('.rows')) return;
      var box = document.createElement('div');
      box.className = 'profile';
      box.appendChild(pic.firstElementChild);
      var side = document.createElement('div');
      side.className = 'profile-side';
      var nm = document.createElement('div');
      nm.className = 'name';
      nm.textContent = h.textContent;
      side.appendChild(nm);
      rows.classList.add('plain');
      side.appendChild(rows);
      box.appendChild(side);
      pic.remove();
      h.replaceWith(box);
    });
  }
  function render(root, src, opts) {
    opts = opts || {};
    root.innerHTML = marked.parse(stripComments(src));
    enhance(root);
    if (opts.counts) addCounts(root);
    sectionize(root);
    profileLayout(root);
    if (opts.tabs) makeTabs(root);
  }

  // ───────── 논문 목록 (publications.md) ─────────
  //   ## 구분 제목  /  - 연도 | 내용
  function parsePubs(src) {
    var secs = [], cur = null;
    stripComments(src).split('\n').forEach(function (line) {
      var m;
      if ((m = line.match(/^##\s+(.+)$/))) { cur = { title: m[1].trim(), items: [] }; secs.push(cur); }
      else if (cur && (m = line.match(/^-\s*(.+?)\s\|\s(.+)$/))) cur.items.push({ y: m[1].trim(), t: m[2].trim() });
    });
    return secs;
  }

  // ───────── 수상 목록 (awards.md) ─────────
  //   ## 연도 / ### 대회명 | 수상명 / - 수상자: … - 작품: … - 주관: … - 링크: …
  function parseAwards(src) {
    var years = [], y = null, it = null;
    stripComments(src).split('\n').forEach(function (raw) {
      var line = raw.trim(), m;
      if (!line) return;
      if ((m = line.match(/^##\s+(.+)$/))) { y = { year: m[1].trim(), items: [] }; years.push(y); it = null; return; }
      if ((m = line.match(/^###\s+(.+)$/)) && y) {
        var parts = m[1].split(' | '), award = parts.length > 1 ? parts.pop().trim() : '';
        it = { event: parts.join(' | ').trim(), award: award, who: '', title: '', host: '', link: '' };
        y.items.push(it);
        return;
      }
      if (it && (m = line.match(/^-\s*([^:：]+?)\s*[:：]\s*(.*)$/))) {
        var k = m[1], v = m[2];
        if (k === '수상자') it.who = v; else if (k === '작품') it.title = v; else if (k === '주관') it.host = v; else if (k === '링크') it.link = v;
      }
    });
    return years;
  }
  function eventHtml(a) {
    return a.link ? '<a href="' + esc(a.link) + '" target="_blank" rel="noopener">' + esc(a.event) + ' ↗</a>' : esc(a.event);
  }
  function renderAwards(root, years) {
    root.innerHTML = years.map(function (y) {
      return '<section class="year-block"><h2>' + esc(y.year) + '</h2><div class="awards">' + y.items.map(function (a) {
        return '<div class="award"><div class="aw-event">' + eventHtml(a) + '</div><div class="aw-prize">' + esc(a.award) + '</div>' +
          (a.who ? '<div class="aw-who">' + inline(a.who) + '</div>' : '') +
          (a.title ? '<div class="aw-title">' + inline(a.title) + '</div>' : '') +
          (a.host ? '<div class="aw-host">' + esc(a.host) + '</div>' : '') + '</div>';
      }).join('') + '</div></section>';
    }).join('');
  }

  // ───────── 페이지별 ─────────
  function pageGeneric(root) {
    var d = document.body.dataset;
    return Promise.all([loadText(d.src), loadNames()]).then(function (r) { render(root, r[0], { tabs: d.tabs === 'true', counts: d.counts === 'true' }); boldNames(root, r[1]); });
  }
  function pageAwards(root) {
    return Promise.all([loadText('content/awards.md'), loadNames()]).then(function (r) { renderAwards(root, parseAwards(r[0])); boldNames(root, r[1]); });
  }
  function pageMembers(root) {
    var TABS = [['professor', 'Professor'], ['students', 'Students'], ['alumni', 'Alumni']];
    var bar = document.getElementById('member-tabs');
    TABS.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = t[1];
      b.dataset.key = t[0];
      b.addEventListener('click', function () { show(t[0], true); });
      bar.appendChild(b);
    });
    function show(key, push) {
      Array.prototype.forEach.call(bar.children, function (b) { b.setAttribute('aria-selected', b.dataset.key === key ? 'true' : 'false'); });
      if (push) history.replaceState(null, '', '#' + key);
      return loadText('content/members/' + key + '.md')
        .then(function (t) { render(root, t, { counts: key !== 'professor' }); })
        .catch(function (e) { fail(root, e); });
    }
    var k = location.hash.replace('#', '');
    return show(TABS.some(function (t) { return t[0] === k; }) ? k : 'professor', false);
  }
  function pageContact(root) {
    return loadText('content/contact.md').then(function (t) {
      var info = document.createElement('div');
      info.className = 'c-info';
      render(info, t);
      root.innerHTML = '';
      root.classList.add('contact-wrap');
      root.appendChild(info);
      root.insertAdjacentHTML('beforeend',
        '<div class="map"><iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" ' +
        'src="https://maps.google.com/maps?q=Hankuk+University+of+Foreign+Studies+Global+Campus+Yongin&output=embed"></iframe>' +
        '<a href="https://www.google.com/maps/search/?api=1&query=Hankuk+University+of+Foreign+Studies+Global+Campus+81+Oedae-ro+Mohyeon-eup+Cheoin-gu+Yongin-si" target="_blank" rel="noopener">Open in Google Maps ↗</a></div>');
    });
  }
  function pageHome(root) {
    return loadText('content/home.md').then(function (t) {
      var html = marked.parse(stripComments(t));
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      // 첫 ## 제목 앞의 글 = 제목 아래 소개 문장
      var sub = '', n = tmp.firstChild;
      while (n && !(n.nodeType === 1 && n.tagName === 'H2')) { var next = n.nextSibling; if (n.nodeType === 1) sub += n.textContent + ' '; tmp.removeChild(n); n = next; }
      document.getElementById('hero-sub').textContent = sub.trim();
      root.innerHTML = tmp.innerHTML;
      enhance(root);
      sectionize(root);
    });
  }
  function homeRecent() {
    var pubBox = document.getElementById('recent-pubs'), awardsBox = document.getElementById('recent-awards');
    return Promise.all([loadText('content/publications.md'), loadText('content/awards.md'), loadNames()]).then(function (r) {
      var all = [];
      parsePubs(r[0]).forEach(function (s) { all = all.concat(s.items); });
      all = all.filter(function (p) { return /^\d{4}$/.test(p.y); })
        .sort(function (a, b) { return Number(b.y) - Number(a.y); }).slice(0, 5);
      pubBox.innerHTML = '<div class="rows narrow">' + all.map(function (p) {
        return '<div class="row"><div class="lab">' + esc(p.y) + '</div><div class="val">' + inline(p.t) + '</div></div>';
      }).join('') + '</div>';
      var recentAw = [];
      parseAwards(r[1]).forEach(function (y) { y.items.forEach(function (a) { recentAw.push({ year: y.year, a: a }); }); });
      awardsBox.innerHTML = '<div class="rows narrow recent">' + recentAw.slice(0, 5).map(function (n) {
        return '<div class="row"><div class="lab">' + esc(n.year) + '</div><div class="val"><div class="aw-event">' + eventHtml(n.a) +
          ' · ' + esc(n.a.award) + '</div>' + (n.a.who ? '<div class="aw-who">' + inline(n.a.who) + '</div>' : '') + '</div></div>';
      }).join('') + '</div>';
      enhance(pubBox);
      boldNames(pubBox, r[2]); boldNames(awardsBox, r[2]);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    chrome();
    if (window.marked) marked.use({ gfm: true, breaks: false });
    var root = document.getElementById('content'), page = document.body.dataset.page, job;
    if (page === 'home') job = Promise.all([pageHome(root), homeRecent()]);
    else if (page === 'awards') job = pageAwards(root);
    else if (page === 'members') job = pageMembers(root);
    else if (page === 'contact') job = pageContact(root);
    else if (page === 'md') job = pageGeneric(root);
    if (job) job.catch(function (e) { fail(root || document.body, e); });
  });
})();
