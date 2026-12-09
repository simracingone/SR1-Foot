/* One-way local snapshot. Personal data is never embedded in the APK. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const androidRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(androidRoot, '..');
const privateRoot = path.join(androidRoot, 'private');
const data = {};
const sourceHashes = {};
const collections = ['clubs', 'teams', 'players', 'matches', 'formations', 'seasons', 'standings', 'settings'];
for (const key of collections) {
  const file = path.join(projectRoot, 'data', `${key}.json`);
  if (!fs.existsSync(file)) {
    if (key !== 'seasons') throw new Error(`Collection PC absente : ${key}`);
    data[key] = [];
    continue;
  }
  const bytes = fs.readFileSync(file);
  sourceHashes[file] = crypto.createHash('sha256').update(bytes).digest('hex');
  data[key] = JSON.parse(bytes.toString('utf8'));
  if (!Array.isArray(data[key])) throw new Error(`Collection PC invalide : ${key}`);
}
const imagePaths = new Set();
function collectImages(value) {
  if (typeof value === 'string' && /^(img|image)\//.test(value)) imagePaths.add(value);
  else if (Array.isArray(value)) value.forEach(collectImages);
  else if (value && typeof value === 'object') Object.values(value).forEach(collectImages);
}
collectImages(data);
const assets = [];
const missingImages = [];
for (const imagePath of imagePaths) {
  const fullPath = path.resolve(projectRoot, imagePath);
  if (!fullPath.startsWith(projectRoot + path.sep)) throw new Error('Image hors du projet');
  if (!fs.existsSync(fullPath)) { missingImages.push(imagePath); continue; }
  const bytes = fs.readFileSync(fullPath);
  if (bytes.length > 12 * 1024 * 1024) throw new Error('Image de plus de 12 Mo');
  assets.push({ path: imagePath, base64: bytes.toString('base64') });
}
const bundle = { format: 'sr1-foot-mobile-preparation', version: 1, exportedAt: new Date().toISOString(), data, assets };
const bytes = Buffer.from(JSON.stringify(bundle));
if (bytes.length > 64 * 1024 * 1024) throw new Error('Paquet de plus de 64 Mo');
for (const [file, hash] of Object.entries(sourceHashes)) {
  if (crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== hash) {
    throw new Error('Les données PC ont changé pendant la copie. Relancer la préparation.');
  }
}
fs.mkdirSync(privateRoot, { recursive: true });
fs.writeFileSync(path.join(privateRoot, 'pc-import.json'), bytes);
const report = {
  createdAt: bundle.exportedAt,
  sourceCounts: Object.fromEntries(collections.map(key => [key, data[key].length])),
  images: assets.length, missingImages,
  bytes: bytes.length,
  sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  sourceHashes,
};
fs.writeFileSync(path.join(privateRoot, 'pc-import-manifest.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ counts: report.sourceCounts, images: report.images, missingImages: missingImages.length, bytes: report.bytes }));
