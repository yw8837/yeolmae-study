const assert = require("node:assert/strict");
global.window = { MALSSI_COURSES: [] };
for (const file of ["english", "japanese", "words", "conversation"])
  require("../site/" + file + ".js");
const courses = window.MALSSI_COURSES;
const seen = new Set();
const counts = {};
assert.deepEqual(courses.map((c) => c.id).sort(), [
  "conv-en",
  "conv-ja",
  "english",
  "japanese",
  "jlpt",
  "toefl",
  "toeic",
  "vocab",
]);
for (const c of courses) {
  assert.ok(
    c.levels.length >= (c.id === "jlpt" ? 5 : (c.id === "japanese" || c.id.startsWith("conv-")) ? 3 : 6),
  );
  let size = 0;
  for (const l of c.levels) {
    assert.ok(l.name && l.title && l.items.length >= 6);
    for (const q of l.items) {
      assert.ok(
        q.prompt?.trim() && q.explain?.trim() && q.id && !seen.has(q.id),
        q.id,
      );
      seen.add(q.id);
      assert.ok(!/TODO|PLACEHOLDER/.test(q.prompt), q.id);
      if (q.options?.length) {
        assert.equal(q.options.length, 4, q.id);
        assert.equal(new Set(q.options.map((s) => s.trim())).size, 4, q.id);
        assert.ok(
          q.options.every((o) => typeof o === "string" && o.trim().length),
          q.id,
        );
      } else if (q.kind === "type") assert.ok(q.model?.trim(), q.id);
      else
        assert.ok(
          ["speak", "write"].includes(q.kind) &&
            q.model?.trim() &&
            q.criteria?.length,
          q.id,
        );
      if (q.kind === "listen") assert.ok(q.audio?.trim(), q.id);
      size++;
    }
  }
  counts[c.id] = [c.levels.length, size];
}
console.log("course -> [levels, questions]", counts);
console.log("CURRICULUM_OK", seen.size);
