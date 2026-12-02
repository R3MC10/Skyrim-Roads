// A seeded Math for sim tests: every Math.random in the game context draws from one stream, so balance sims give the
// same numbers on every run (no flaky "13% vs 15%" failures). Usage: vm.createContext({ ..., Math: require("./seedmath")(1234) })
module.exports = function seeded(seed) {
  let a = seed >>> 0; const M = Object.create(Math);
  M.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  M.reseed = (s) => { a = s >>> 0; };
  return M;
};
