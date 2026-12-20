/* =========================================================
   sketch.js：p5.js 起始畫面（任何 H5P 題型都能用）
   ---------------------------------------------------------
   已經會：
     - 顯示題型與分頁（頁籤點一下 → H5P 跳過去）
     - Game Map 顯示地圖與關卡節點（點節點 → H5P 開啟關卡）
     - 互動影片顯示時間軸
     - 每作答一題就跳出一顆球（綠＝對、紅＝錯）
     - 右上角顯示得分圓環
     - 下方兩個按鈕：重新作答、顯示答案
   學習2～4 請 AI 依你的題型改寫這個檔案
   ========================================================= */
const KIND_NAME = { cp: "互動簡報", ib: "互動書", iv: "互動影片", bs: "分支情境", qs: "題組", gm: "Game Map", other: "其他題型" };
let info = { kind: "", library: "等待 H5P 載入…", title: "", pages: [], mapStages: [], mapBackground: "" };
let page = { index: -1, total: 0, label: "" };
let time = null;
let balls = [];
let mapBackgroundImage = null;
const pageResult = {};          // 第幾頁 → 'ok' / 'ng'
let tabs = [], mapMarkers = [], buttons = [];

function setup() {
  const holder = document.getElementById("p5-holder");
  createCanvas(holder.clientWidth || 400, 420).parent(holder);
  textFont("sans-serif");

  H5PBridge.on("ready", d => {
    info = d;
    if (info.kind === "gm") {
      resizeCanvas(holder.clientWidth || 400, 500);
      if (info.mapBackground) {
        loadImage(`h5p/main/content/${info.mapBackground}`, image => {
          mapBackgroundImage = image;
        }, error => console.error("Game Map 背景圖載入失敗：", error));
      }
    }
  });
  H5PBridge.on("page", p => { page = p; });
  H5PBridge.on("time", t => { time = t; });
  H5PBridge.on("answer", r => {
    if (page.index >= 0) pageResult[page.index] = r.correct ? "ok" : "ng";
    balls.push({ x: random(40, width - 40), y: 120, vy: random(-3, -1), r: 22, ok: r.correct, label: r.correct ? "✔" : "✘" });
    if (balls.length > 30) balls.shift();
  });
}

function windowResized() {
  const holder = document.getElementById("p5-holder");
  resizeCanvas(holder.clientWidth || 400, info.kind === "gm" ? 500 : 420);
}

function draw() {
  background(250, 251, 255);
  drawHeader();
  if (info.kind === "gm") drawGameMap();
  else drawTabs();
  if (info.kind === "iv") drawTimeline();
  drawBalls();
  drawScore();
  drawButtons();
}

function drawHeader() {
  noStroke(); fill(31, 59, 87); rect(0, 0, width, 54);
  fill(255); textSize(16); textAlign(LEFT, CENTER);
  text(KIND_NAME[info.kind] ? `${KIND_NAME[info.kind]}（${info.library}）` : info.library, 14, 18);
  fill(190, 210, 230); textSize(13);
  text(page.index >= 0 ? `目前：${page.label}` : "還沒有分頁資訊", 14, 38);
}

function drawGameMap() {
  mapMarkers = [];
  const box = {
    x: 12,
    y: 66,
    w: width - 24,
    h: min((width - 24) * 1737 / 3000, 245)
  };

  if (mapBackgroundImage) image(mapBackgroundImage, box.x, box.y, box.w, box.h);
  else {
    noStroke(); fill(232, 241, 229); rect(box.x, box.y, box.w, box.h, 8);
  }

  const pointFor = stage => ({
    x: box.x + (stage.x + stage.width / 2) * box.w / 100,
    y: box.y + (stage.y + stage.height / 2) * box.h / 100
  });

  stroke(255, 255, 255, 210); strokeWeight(3);
  info.mapStages.forEach((stage, i) => {
    const from = pointFor(stage);
    stage.neighbors.forEach(next => {
      if (next <= i || !info.mapStages[next]) return;
      const to = pointFor(info.mapStages[next]);
      line(from.x, from.y, to.x, to.y);
    });
  });

  const radius = constrain(width * 0.035, 10, 14);
  info.mapStages.forEach((stage, i) => {
    const point = pointFor(stage);
    const selected = i === page.index;
    const result = pageResult[i];
    stroke(selected ? color(31, 59, 87) : 255);
    strokeWeight(selected ? 3 : 2);
    fill(result === "ok" ? color(46, 170, 100) : result === "ng" ? color(230, 70, 90) : selected ? color(255, 190, 55) : color(255));
    circle(point.x, point.y, radius * 2);
    noStroke(); fill(31, 59, 87); textSize(10); textAlign(CENTER, CENTER);
    text(i + 1, point.x, point.y);
    mapMarkers.push({ x: point.x, y: point.y, r: radius + 4, i });
  });

  const title = page.index >= 0 ? `第 ${page.index + 1} 關：${page.label}` : "點選地圖節點開始";
  noStroke(); fill(31, 59, 87); textSize(14); textAlign(LEFT, CENTER);
  text(fitText(title, width - 28), 14, box.y + box.h + 19);
  fill(100); textSize(12);
  text("點選下方節點可開啟關卡；紅色或綠色代表最近作答結果。", 14, box.y + box.h + 42);
}

function drawTabs() {
  tabs = [];
  const n = info.pages.length;
  if (!n) return;
  const w = min(120, (width - 20) / n - 6);
  info.pages.forEach((label, i) => {
    const x = 10 + i * (w + 6), y = 64, h = 34;
    const cur = i === page.index;
    stroke(cur ? color(31, 59, 87) : 200); strokeWeight(cur ? 2 : 1);
    fill(pageResult[i] === "ok" ? color(214, 245, 226) : pageResult[i] === "ng" ? color(255, 224, 228) : cur ? color(232, 240, 250) : 255);
    rect(x, y, w, h, 6);
    noStroke(); fill(40); textSize(12); textAlign(CENTER, CENTER);
    text(fitText(label, w), x + w / 2, y + h / 2);
    tabs.push({ x, y, w, h, i });
  });
}

function drawTimeline() {
  if (!time || !time.duration) return;
  const x = 14, y = 110, w = width - 28;
  noStroke(); fill(225); rect(x, y, w, 8, 4);
  fill(79, 209, 197); rect(x, y, w * time.now / time.duration, 8, 4);
  fill(90); textSize(11); textAlign(RIGHT, TOP);
  text(`${time.now.toFixed(1)} / ${time.duration.toFixed(0)} 秒`, x + w, y + 12);
}

function drawBalls() {
  for (const b of balls) {
    b.vy += 0.25; b.y += b.vy;
    const floor = height - 70;
    if (b.y > floor - b.r) { b.y = floor - b.r; b.vy *= -0.55; }
    noStroke(); fill(b.ok ? color(46, 170, 100) : color(230, 70, 90));
    circle(b.x, b.y, b.r * 2);
    fill(255); textSize(16); textAlign(CENTER, CENTER); text(b.label, b.x, b.y + 1);
  }
}

function drawScore() {
  const s = H5PBridge.score();
  const gameMap = info.kind === "gm";
  const cx = width - (gameMap ? 44 : 60), cy = gameMap ? height - 130 : 190, d = gameMap ? 58 : 80;
  noFill(); stroke(230); strokeWeight(10); circle(cx, cy, d);
  if (s.max) { stroke(255, 176, 32); arc(cx, cy, d, d, -HALF_PI, -HALF_PI + TWO_PI * s.score / s.max); }
  noStroke(); fill(40); textAlign(CENTER, CENTER); textSize(18);
  text(`${s.score}/${s.max}`, cx, cy);
  textSize(11); fill(110); text("得分", cx, cy + d / 2 + 14);
}

function drawButtons() {
  buttons = [
    { label: "重新作答", fn: () => { H5PBridge.reset(); balls = []; for (const k in pageResult) delete pageResult[k]; } },
    { label: "顯示答案", fn: () => H5PBridge.showSolutions() }
  ];
  buttons.forEach((b, i) => {
    b.x = 14 + i * 110; b.y = height - 50; b.w = 100; b.h = 36;
    const hover = mouseX > b.x && mouseX < b.x + b.w && mouseY > b.y && mouseY < b.y + b.h;
    noStroke(); fill(hover ? color(45, 85, 125) : color(31, 59, 87)); rect(b.x, b.y, b.w, b.h, 8);
    fill(255); textSize(14); textAlign(CENTER, CENTER); text(b.label, b.x + b.w / 2, b.y + b.h / 2);
  });
}

function mousePressed() {
  for (const marker of mapMarkers) {
    if (dist(mouseX, mouseY, marker.x, marker.y) <= marker.r) return H5PBridge.goTo(marker.i);
  }
  for (const t of tabs) if (inside(t)) return H5PBridge.goTo(t.i);
  for (const b of buttons) if (inside(b)) return b.fn();
}
const inside = r => mouseX > r.x && mouseX < r.x + r.w && mouseY > r.y && mouseY < r.y + r.h;

function fitText(s, w) {
  s = String(s || "");
  if (textWidth(s) <= w - 10) return s;
  while (s.length > 1 && textWidth(s + "…") > w - 10) s = s.slice(0, -1);
  return s + "…";
}
