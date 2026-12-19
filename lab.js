const el = (id) => document.getElementById(id);
const slider = el("step");
let examples;
function render() {
  const { draft, source, trace } = examples[el("kind").value];
  slider.max = trace.length;
  const n = Number(slider.value),
    step = trace[n - 1],
    ledger = { ...draft };
  for (const { action } of trace.slice(0, n))
    if (action.tool === "put") ledger[action.city] = action.cny;
  el("ledger").replaceChildren();
  let count = 0;
  for (const [city, amount] of Object.entries(source)) {
    const tr = document.createElement("tr");
    if (amount * 10000 !== ledger[city]) {
      tr.classList.add("bad");
      count++;
    }
    if (city === step?.action.city) tr.classList.add("focus");
    for (const value of [
      city,
      amount,
      ledger[city]?.toLocaleString("en-US") ?? "缺失",
    ]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    el("ledger").append(tr);
  }
  el("status").textContent =
    n +
    " / " +
    trace.length +
    "　·　" +
    (n === trace.length && !count ? "已提交" : "差异 " + count + " 处");
  el("call").textContent = step
    ? JSON.stringify(step, null, 2)
    : "任务目标\n\n逐城查询原文，修正金额。\n所有城市核对完成后提交。";
  el("prev").disabled = !n;
  el("next").disabled = n === trace.length;
}
fetch("examples.json")
  .then((r) => r.json())
  .then((x) => {
    examples = x;
    render();
    el("start").onclick = el("kind").onchange = () => {
      slider.value = 0;
      render();
    };
    slider.oninput = render;
    el("prev").onclick = () => {
      slider.stepDown();
      render();
    };
    el("next").onclick = () => {
      slider.stepUp();
      render();
    };
  })
  .catch(() => (el("status").textContent = "示例加载失败，请通过 HTTP 打开。"));
