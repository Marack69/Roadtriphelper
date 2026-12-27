#!/usr/bin/env node
/* Avance le numéro de version et le recopie dans les pages, le CSS et js/version.js.
   Usage : node tools/bump-version.js
           node tools/bump-version.js 2026-12-02-2
*/
var fs = require("fs");
var path = require("path");
var Version = require("../js/version.js");

var root = path.join(__dirname, "..");
var files = [
  "js/version.js",
  "index.html",
  "tests.html",
  "css/styles.css",
  "sw.js",
  "confidentialite.html",
  "suppression-donnees.html"
];

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

var current = Version.VERSION;
var next = process.argv[2] || Version.nextVersion(current, todayStamp());
if (!/^\d{4}-\d{2}-\d{2}-\d+$/.test(next)) {
  console.error("Version refusée : " + next);
  process.exit(1);
}
if (next === current) {
  console.error("La version est déjà " + current);
  process.exit(1);
}

var i, file, text, count;
for (i = 0; i < files.length; i++) {
  file = path.join(root, files[i]);
  text = fs.readFileSync(file, "utf8");
  count = text.split(current).length - 1;
  if (!count) {
    console.error("Introuvable dans " + files[i] + " : " + current);
    process.exit(1);
  }
  fs.writeFileSync(file, text.split(current).join(next));
  console.log(files[i] + " · " + count);
}
console.log(current + " → " + next);
