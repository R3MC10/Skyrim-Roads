// Every game/*.js file must parse (a broken file can break the whole bundle on phones).
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const W = process.env.W || path.join(__dirname, "../game/");
let bad = 0;
for (const f of fs.readdirSync(W).filter((f) => f.endsWith(".js"))) {
  try { execFileSync(process.execPath, ["--check", W + f], { stdio: "pipe" }); }
  catch (e) { bad++; console.log("FAIL " + f + "\n" + String(e.stderr).split("\n").slice(0, 4).join("\n")); }
}
console.log(bad ? `${bad} FAILED` : "syntax ok");
process.exit(bad ? 1 : 0);
