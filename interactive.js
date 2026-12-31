// script.js – Interactive robot arm (Video 2 / Interactive Learning page)
// Works offline: no libraries, no internet. Only runs on a page that has <canvas id="armCanvas">.

const L1 = 20, L2 = 15;                       // link lengths in cm (team facts)
const CUP = { x: 17.3, y: 25.0 };             // cup position in cm (team example)
const COLOURS = { link1: '#2563a8', link2: '#e8820c', joint: '#3d4450', cup: '#2e9d5b', grid: '#e6e8ec', axis: '#9aa1ab', text: '#3d4450' };
const rad = deg => deg * Math.PI / 180;

// Forward kinematics: angles in degrees -> elbow and hand positions in cm
function hand(theta1, theta2) {
  const elbow = { x: L1 * Math.cos(rad(theta1)),
                  y: L1 * Math.sin(rad(theta1)) };
  const end = { x: elbow.x + L2 * Math.cos(rad(theta1 + theta2)),
                y: elbow.y + L2 * Math.sin(rad(theta1 + theta2)) };
  return { elbow, end };
}

(function () {
  const canvas = document.getElementById('armCanvas');
  if (!canvas) return;                          // not the interactive page
  const ctx = canvas.getContext('2d');
  const s1 = document.getElementById('theta1'), s2 = document.getElementById('theta2');
  const out = id => document.getElementById(id);

  const scale = 8;                              // pixels per cm
  const originX = canvas.width / 2, originY = canvas.height - 90;

  // canvas position of a point (px, py) in cm. The canvas counts y downwards, so subtract.
  const toScreen = (px, py) => ({ x: originX + px * scale, y: originY - py * scale });

  function line(a, b, colour, width) {
    ctx.beginPath(); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function circle(p, r, colour) { ctx.beginPath(); ctx.fillStyle = colour; ctx.arc(p.x, p.y, r, 0, 2 * Math.PI); ctx.fill(); }
  function label(text, p, dx, dy, colour, align) {
    ctx.fillStyle = colour || COLOURS.text; ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = align || 'left'; ctx.fillText(text, p.x + dx, p.y + dy);
  }

  function drawGrid() {
    ctx.font = '11px system-ui, sans-serif';
    for (let cm = -40; cm <= 40; cm += 5) {
      const v = toScreen(cm, 0), h = toScreen(0, cm);
      line({ x: v.x, y: 0 }, { x: v.x, y: canvas.height }, COLOURS.grid, 1);
      line({ x: 0, y: h.y }, { x: canvas.width, y: h.y }, COLOURS.grid, 1);
      if (cm % 10 === 0 && cm !== 0 && Math.abs(cm) < 40) {
        ctx.fillStyle = COLOURS.axis; ctx.textAlign = 'center'; ctx.fillText(cm, v.x, originY + 16);
        ctx.textAlign = 'right'; ctx.fillText(cm, originX - 6, h.y + 4);
      }
    }
    line({ x: 0, y: originY }, { x: canvas.width, y: originY }, COLOURS.axis, 1.5);
    line({ x: originX, y: 0 }, { x: originX, y: canvas.height }, COLOURS.axis, 1.5);
    label('x (cm)', { x: canvas.width - 8, y: originY }, 0, -8, COLOURS.axis, 'right');
    label('y (cm)', { x: originX, y: 0 }, 8, 16, COLOURS.axis);
  }

  function drawCup() {
    const c = toScreen(CUP.x, CUP.y), w = 16, h = 20;
    ctx.fillStyle = COLOURS.cup;
    ctx.beginPath();
    ctx.moveTo(c.x - w / 2, c.y - h / 2); ctx.lineTo(c.x + w / 2, c.y - h / 2);
    ctx.lineTo(c.x + w / 2 - 3, c.y + h / 2); ctx.lineTo(c.x - w / 2 + 3, c.y + h / 2);
    ctx.closePath(); ctx.fill();
    label('Cup (17.3, 25.0)', c, 14, 24, COLOURS.cup);
  }

  function draw() {
    const t1 = Number(s1.value), t2 = Number(s2.value);
    const { elbow, end } = hand(t1, t2);
    const shoulder = toScreen(0, 0), e = toScreen(elbow.x, elbow.y), h = toScreen(end.x, end.y);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawCup();

    ctx.fillStyle = COLOURS.joint; ctx.fillRect(shoulder.x - 22, shoulder.y, 44, 12); // base
    line(shoulder, e, COLOURS.link1, 12);
    line(e, h, COLOURS.link2, 10);
    circle(shoulder, 8, COLOURS.joint); circle(e, 7, COLOURS.joint); circle(h, 6, COLOURS.joint);

    label('Shoulder', shoulder, -12, 30, COLOURS.text, 'right');
    label('Elbow', e, 12, -10);
    label('Hand', h, 12, -10);

    const x = end.x.toFixed(1), y = end.y.toFixed(1);
    ['theta1Value', 'theta1Out'].forEach(id => { if (out(id)) out(id).textContent = t1 + '°'; });
    ['theta2Value', 'theta2Out'].forEach(id => { if (out(id)) out(id).textContent = t2 + '°'; });
    out('handX').textContent = (x === '-0.0' ? '0.0' : x) + ' cm';
    out('handY').textContent = (y === '-0.0' ? '0.0' : y) + ' cm';
    const reached = Math.hypot(end.x - CUP.x, end.y - CUP.y) < 1;
    out('cupStatus').textContent = reached ? 'The hand reached the cup!' : '';
  }

  s1.addEventListener('input', draw);
  s2.addEventListener('input', draw);
  document.getElementById('resetArm').addEventListener('click', () => { s1.value = 30; s2.value = 60; draw(); });
  draw();
})();
