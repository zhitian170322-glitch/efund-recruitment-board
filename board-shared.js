// 易方达 / 国信 / 鹏华 看板共用：入职庆祝 + 今天笔试/面试跟进（同一份渲染代码，保证各模板一致）
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function roundKind(round) { return round === '二面' || round === '笔试' ? round : '一面'; }
  function roundClass(round) { var k = roundKind(round); return k === '一面' ? 'r1' : (k === '笔试' ? 'exam' : 'r2'); }
  function roundAccent(round) { var k = roundKind(round); return k === '一面' ? 'round-r1' : (k === '笔试' ? 'round-exam' : 'round-r2'); }
  function rich(s) {
    return esc(s)
      .replace(/\{\{大\}\}([\s\S]+?)\{\{\/大\}\}/g, '<span class="fs-lg">$1</span>')
      .replace(/\{\{小\}\}([\s\S]+?)\{\{\/小\}\}/g, '<span class="fs-sm">$1</span>')
      .replace(/\*\*([\s\S]+?)\*\*/g, '<span class="red">$1</span>')
      .replace(/\n/g, '<br>');
  }
  function ivColumns(n, landscape) {
    if (n <= 1) return '1fr';
    if (n === 2) return '1fr 1fr';
    if (!landscape) return '1fr 1fr 1fr';
    if (n === 3) return '1fr 1fr 1fr';
    if (n === 4) return '1fr 1fr 1fr 1fr';
    return 'repeat(4, 1fr)';
  }
  function renderInterviews(interviews) {
    document.getElementById('iv-hint').textContent = interviews.length + ' 人';
      var ivList = document.getElementById('iv-list');
      var landscape = document.body.classList.contains('landscape');
      ivList.style.gridTemplateColumns = ivColumns(interviews.length, landscape);
      if (!interviews.length) {
        ivList.innerHTML = '<div class="empty-hint">暂无今日面试</div>';
      } else {
        ivList.innerHTML = interviews.map(function (iv) {
          var round = roundKind(iv.round);
          return (
            '<article class="iv ' + roundAccent(round) + '">' +
              '<div class="iv-accent" aria-hidden="true"></div>' +
              '<div class="iv-body">' +
                '<div class="iv-top">' +
                  '<div class="iv-name">' + rich(iv.name || '') + '</div>' +
                  '<span class="iv-pill ' + roundClass(round) + '">' + esc(round) + '</span>' +
                '</div>' +
                '<div class="iv-when">' + (iv.when ? rich(iv.when) : '&nbsp;') + '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('');
      }

  }
  function renderCelebrate(data) {
      var celeBlock = document.getElementById('cele-block');
      var cele = data.celebrate || {};
      var people = Array.isArray(cele.people) ? cele.people.filter(function (p) {
        return p && (String(p.name || '').trim() || String(p.title || '').trim());
      }) : [];
      var showCele = !!cele.enabled && people.length > 0;
      if (celeBlock) {
        celeBlock.hidden = !showCele;
        if (showCele) {
          document.getElementById('cele-hint').textContent = people.length + ' 人';
          var follows = [];
          people.forEach(function (p) {
            var f = String(p.follow || '').trim();
            if (f && follows.indexOf(f) < 0) follows.push(f);
          });
          var kicker = String(cele.kicker || '恭喜').trim() || '恭喜';
          var hi = kicker;
          if (follows.length === 1 && hi.indexOf(follows[0]) < 0) hi = kicker + follows[0];
          hi += ' 🎉';
          var n = people.length;
          var map = {1:'一',2:'两',3:'三',4:'四',5:'五',6:'六',7:'七',8:'八',9:'九',10:'十'};
          var nCN = map[n] || String(n);
          var mid = String(cele.summary || '').trim();
          if (!mid) mid = '今天入场' + (data.client || '') + nCN + '人';
          var parts = people.map(function (p) {
            var t = String(p.title || '').trim();
            var nm = String(p.name || '').trim();
            if (t && nm) return t + '·' + nm;
            return t || nm;
          }).filter(Boolean);
          var cheer = String(cele.cheer || '').trim();
          var loEl = document.getElementById('cele-lo');
          document.getElementById('cele-hi').textContent = hi;
          document.getElementById('cele-mid').textContent = mid;
          if (parts.length && cheer) {
            loEl.innerHTML = esc(parts.join(' ｜ ')) +
              '<div style="margin-top:10px;font-size:28px;color:#3a3a3c">' + esc(cheer) + '</div>';
          } else if (parts.length) {
            loEl.textContent = parts.join(' ｜ ');
          } else {
            loEl.textContent = cheer || '继续加油，再接再入！';
          }
        }
      }

  }
  function formatPendingDate(isoOrCn) {
    var s = String(isoOrCn || '').trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) m = s.match(/(\d{4})\s*[年\-\/.]\s*(\d{1,2})\s*[月\-\/.]\s*(\d{1,2})/);
    if (!m) m = s.match(/(\d{1,2})\s*月\s*(\d{1,2})/);
    if (!m) return s ? ('预计' + s + '入职') : '';
    var mo = +m[m.length === 4 ? 2 : 1], d = +m[m.length === 4 ? 3 : 2];
    return '预计' + mo + '月' + d + '日入职';
  }
  function renderPending(data) {
    var block = document.getElementById('pending-block');
    if (!block) return;
    var pend = data.pending || {};
    var people = Array.isArray(pend.people) ? pend.people.filter(function (p) {
      return p && String(p.name || '').trim();
    }) : [];
    var show = !!pend.enabled && people.length > 0;
    block.hidden = !show;
    if (!show) return;
    document.getElementById('pending-hint').textContent = people.length + ' 人';
    var list = document.getElementById('pending-list');
    list.style.gridTemplateColumns = ivColumns(people.length);
    list.innerHTML = people.map(function (p) {
      var when = formatPendingDate(p.date);
      return (
        '<article class="pd">' +
          '<div class="pd-accent" aria-hidden="true"></div>' +
          '<div class="pd-body">' +
            '<div class="pd-top">' +
              '<div class="pd-name">' + esc(p.name || '') + '</div>' +
              '<span class="pd-pill">待入职</span>' +
            '</div>' +
            (p.title ? '<div class="pd-role">' + esc(p.title) + '</div>' : '') +
            '<div class="pd-when">' + (when ? esc(when) : '&nbsp;') + '</div>' +
            (p.follow ? '<div class="pd-follow">跟进：' + esc(p.follow) + '</div>' : '') +
          '</div>' +
        '</article>'
      );
    }).join('');
  }
  function applyOrientation(data) { document.body.classList.toggle('landscape', !!data && data.orientation === 'landscape'); }
  window.BoardShared = { applyOrientation: applyOrientation, esc: esc, renderInterviews: renderInterviews, renderCelebrate: renderCelebrate, renderPending: renderPending,
    filterInterviews: function (data) { return (Array.isArray(data.interviews) ? data.interviews : []).filter(function (iv) { return iv && String(iv.name || '').trim(); }); } };
})();
