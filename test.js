const assert = require("node:assert/strict");
const vm = require("node:vm");
vm.runInThisContext(
  require("node:fs").readFileSync(__dirname + "/core.js", "utf8"),
);
assert.equal(diff("1.2万", "12,000")[0].status, "匹配");
assert.equal(diff("2亿", "200 million")[0].status, "匹配");
assert.equal(diff("42%", "42").length, 2);
assert.equal(diff("4 4", "4")[1].status, "仅原文");
assert.equal(diff("０.０００３万", "3")[0].status, "匹配");
assert.equal(diff("-0.05", "0.05").length, 2);
assert.deepEqual(diff("", ""), []);
console.log("factpair passed");
assert.equal(diff("1.2亿元", "CNY 120 million").length, 1);
assert.equal(diff("3个百分点", "3%").length, 2);
assert.equal(diff("USD 3", "3元").length, 2);
assert.equal(diff("2025年4月2日", "2025-04-02")[0].status, "匹配");
assert.equal(diff("2.50公斤", "2500 g")[0].status, "匹配");
assert.equal(diff("9007199254740993", "9007199254740992").length, 2);
assert.equal(audit("320\n230", "230\n320").filter((x) => x.flag).length, 2);
assert.equal(audit("320\n230", "230\n320", true)[0].flag, false);
assert.ok(audit("中文", "")[0].flag);
