/* charts.js — RumahAnggaran
 * One job: draw the site's charts on <canvas> with plain code, no library.
 * Two chart types: a donut (share of a total) and horizontal bars
 * (amount per category). Both scale for crisp rendering on phones.
 */
'use strict';

var RumahAnggaranCharts = (function () {

  function fitCanvas(canvas) {
    var ratio = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var width = Math.max(120, Math.round(rect.width));
    var height = Math.max(120, Math.round(rect.height));
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx: ctx, width: width, height: height };
  }

  function drawDonut(canvasId, slices, centerLabel, centerValue) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var box = fitCanvas(canvas);
    var ctx = box.ctx;
    ctx.clearRect(0, 0, box.width, box.height);
    var total = 0;
    slices.forEach(function (s) { total += s.value; });
    var cx = box.width / 2;
    var cy = box.height / 2;
    var outer = Math.min(box.width, box.height) / 2 - 8;
    var inner = outer * 0.62;
    if (total <= 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, outer, 0, Math.PI * 2);
      ctx.fillStyle = '#e8e2d4';
      ctx.fill();
    } else {
      var angle = -Math.PI / 2;
      slices.forEach(function (s) {
        var sweep = (s.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, outer, angle, angle + sweep);
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.fill();
        angle += sweep;
      });
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.fillStyle = '#faf6ef';
      ctx.fill();
    }
    ctx.fillStyle = '#1b4332';
    ctx.textAlign = 'center';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(centerLabel, cx, cy - 4);
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(centerValue, cx, cy + 16);
  }

  function drawBars(canvasId, rows) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var box = fitCanvas(canvas);
    var ctx = box.ctx;
    ctx.clearRect(0, 0, box.width, box.height);
    var max = 0;
    rows.forEach(function (r) { if (r.value > max) max = r.value; });
    if (max <= 0) max = 1;
    var rowHeight = 34;
    var labelWidth = 118;
    var barHeight = 16;
    rows.forEach(function (row, i) {
      var y = i * rowHeight + 8;
      ctx.fillStyle = '#33413a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(row.label, 0, y + 12);
      var trackX = labelWidth;
      var trackW = box.width - labelWidth - 8;
      ctx.fillStyle = '#e8e2d4';
      ctx.fillRect(trackX, y, trackW, barHeight);
      var barW = Math.max(2, (row.value / max) * trackW);
      ctx.fillStyle = row.color;
      ctx.fillRect(trackX, y, barW, barHeight);
      ctx.fillStyle = '#1b4332';
      ctx.font = '700 11px system-ui, sans-serif';
      var labelX = trackX + barW + 6;
      var labelW = ctx.measureText(row.short).width;
      if (labelX + labelW > box.width - 4 && barW > labelW + 12) {
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'right';
        ctx.fillText(row.short, trackX + barW - 6, y + 12);
        ctx.textAlign = 'left';
      } else {
        ctx.fillText(row.short, labelX, y + 12);
      }
    });
  }

  // A tiny legend builder so every chart explains its own colours.
  function renderLegend(elementId, slices) {
    var el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML = '';
    slices.forEach(function (s) {
      var item = document.createElement('span');
      item.className = 'legend-item';
      var dot = document.createElement('i');
      dot.style.background = s.color;
      item.appendChild(dot);
      item.appendChild(document.createTextNode(s.label + ' ' + s.pct + '%'));
      el.appendChild(item);
    });
  }

  return {
    drawDonut: drawDonut,
    drawBars: drawBars,
    renderLegend: renderLegend
  };
})();
