const $ = (id) => document.getElementById(id);
let report = [];
const inputs = ["src", "dst", "mode"];
$("src").value =
  "2025年4月2日，营收达到 1.2 亿元。\n上海新增 320 名用户。\n广州新增 230 名用户。\n转化率提高 3 个百分点。\n样品质量 2.5 公斤。";
$("dst").value =
  "Revenue reached CNY 120 million on 2025-04-02.\nShanghai added 230 users.\nGuangzhou added 320 users.\nConversion increased by 3%.\nThe sample weighed 2500 g.";
function invalidate() {
  report = [];
  $("out").replaceChildren();
  $("stats").replaceChildren();
  $("msg").textContent = "内容已修改，请重新核查。";
}
for (const id of inputs) $(id).oninput = invalidate;
for (const id of ["left", "right"])
  $(id).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 1200000) {
      $("msg").textContent = "文件过大";
      return;
    }
    $(id === "left" ? "src" : "dst").value = await f.text();
    invalidate();
    e.target.value = "";
  };
function run() {
  try {
    report = audit(
      $("src").value,
      $("dst").value,
      $("mode").selectedIndex === 1,
    );
    $("msg").textContent = report.some(
      (x) => !!x.source.trim() !== !!x.target.trim(),
    )
      ? "存在空缺段落，请先检查换行对齐。"
      : "";
    $("filter").selectedIndex = 0;
    draw();
  } catch (e) {
    invalidate();
    $("msg").textContent = e.message;
  }
}
function add(parent, tag, t, cls = "") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = t;
  parent.append(node);
  return node;
}
function draw() {
  const pending = report.filter((r) => r.flag && !r.decision);
  $("stats").replaceChildren();
  for (const [name, n] of [
    ["段落", report.length],
    [
      "匹配数字",
      report.reduce(
        (s, r) => s + r.rows.filter((x) => x.status === "匹配").length,
        0,
      ),
    ],
    ["待复核段落", pending.length],
    ["已处理", report.filter((r) => r.decision).length],
  ]) {
    add(add($("stats"), "div", name), "b", n);
  }
  const visible = [pending, report.filter((r) => r.decision), report][
    $("filter").selectedIndex
  ];
  $("out").replaceChildren();
  if (!visible.length) add($("out"), "p", "当前筛选下没有记录。");
  for (const r of visible) {
    const el = add($("out"), "article", "", r.flag && !r.decision ? "" : "ok");
    add(
      el,
      "b",
      "#" +
        r.line +
        "　" +
        (r.decision || (r.flag ? "待核查" : "未发现数字差异")),
    );
    const pair = add(el, "div", "", "grid");
    for (const t of [r.source, r.target]) add(pair, "p", t || "（空）");
    const tags = add(el, "div", "", "actions");
    for (const x of r.rows)
      add(
        tags,
        "span",
        x.status + " · " + (x.source || x.target) + " → " + x.key,
        "pill " + (x.status === "匹配" ? "" : "warn"),
      );
    if (r.flag) {
      const note = add(el, "input", "");
      note.placeholder = "复核依据";
      note.value = r.note || "";
      note.oninput = () => (r.note = note.value);
      const actions = add(el, "div", "", "actions");
      actions.style.marginTop = "14px";
      actions.append(note);
      for (const v of r.decision ? ["撤回"] : ["确认差错", "允许差异"])
        add(actions, "button", v).onclick = () => {
          r.decision = v === "撤回" ? "" : v;
          draw();
        };
    }
  }
}
function download(csv) {
  if (!report.length) return;
  const cell = (x) =>
    '"' +
    String(x)
      .replace(/^\s*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const rows = [
    ["line", "source", "target", "status", "mismatches", "note"],
    ...report.map((r) => [
      r.line,
      r.source,
      r.target,
      r.decision || (r.flag ? "待核查" : "匹配"),
      r.rows
        .filter((x) => x.status !== "匹配")
        .map((x) => x.status + ":" + x.key)
        .join(" | "),
      r.note || "",
    ]),
  ];
  const text = csv
    ? "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")
    : JSON.stringify(report, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = "factpair." + (csv ? "csv" : "json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("csv").onclick = () => download(true);
$("json").onclick = () => download(false);
$("print").onclick = () => print();
$("filter").onchange = draw;
$("run").onclick = run;
$("clear").onclick = () => {
  $("src").value = $("dst").value = "";
  invalidate();
};
run();
