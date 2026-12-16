import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(root, 'index.html');
const distDir = path.join(root, 'dist');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

assert(fs.existsSync(htmlPath), 'index.html がありません');
const html = fs.readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="book-data" type="application\/json">([\s\S]*?)<\/script>/);
assert(match, 'book-data がありません');
const items = JSON.parse(match[1]);

// PDF「トコの絵本棚」と1冊ずつ照らし合わせるための正解表（題名・ページ数・くくり）
const expected = [
  ['Brown Bear, Brown Bear, What Do You See?', 26, 'song'],
  ['Polar Bear, Polar Bear, What Do You Hear?', 32, 'song'],
  ['Twinkle, Twinkle, Little Star', 12, 'song'],
  ['You Are My Sunshine', 12, 'song'],
  ['Down by the Station', 14, 'song'],
  ['Five Little Ducks', 14, 'song'],
  ['I Love the Mountains', 34, 'song'],
  ['Dear Zoo', 18, 'classic'],
  ['Excuse Me!', 14, 'classic'],
  ['Yummy Yucky', 24, 'classic'],
  ['I am a Bunny', 26, 'classic'],
  ['I Like It When . . .', 22, 'classic'],
  ['Pat the Bunny', 20, 'trick'],
  ['From Head to Toe', 28, 'trick'],
  ['Mr. Brown Can Moo! Can You?', 24, 'trick'],
  ['Goodnight Moon', 34, 'rhyme'],
  ['Time for a Hug', 22, 'rhyme'],
  ['Hop on Pop', 24, 'rhyme'],
  ['A Cheese and Tomato Spider', 24, '2'],
  ['Ketchup on Your Cornflakes?', 24, '2'],
  ['Shark in the Park', 24, '2'],
  ['No, David!', 32, '2'],
  ["Don't Push the Button!", 28, '2'],
  ['Are You Ready to Play Outside?', 64, '2'],
  ["Let's Go for a Drive!", 64, '2'],
  ["We're Going on a Bear Hunt", 40, '2'],
  ['Pete the Cat and his Four Groovy Buttons', 40, '2'],
  ['Clever Rabbit and the Wolves', 32, '3'],
  ['Papa, Please Get the Moon for Me', 32, '3'],
  ['The Doorbell Rang', 24, '3'],
  ["Don't Forget The Bacon!", 24, '3'],
  ['The Very Hungry Caterpillar', 32, '3'],
  ['Rain', 40, '3'],
  ["Don't Let the Pigeon Drive the Bus!", 36, '3'],
  ["There's a Fly Guy in My Soup", 30, '3']
];

assert(items.length === 35, `冊数が35冊ではありません: ${items.length}`);
assert(new Set(items.map((item) => item.id)).size === 35, 'idが重複しています');
items.forEach((item, index) => {
  const [title, pages, place] = expected[index];
  assert(item.id === index + 1, `${index + 1}冊目のidがずれています`);
  assert(item.title === title, `${item.id} の題名がPDFと違います: ${item.title}`);
  assert(item.pages === pages, `${item.id} のページ数がPDFと違います: ${item.pages}`);
  const actualPlace = item.group === '1' ? item.sub : item.group;
  assert(actualPlace === place, `${item.id} のくくりがPDFと違います: ${actualPlace}`);
  for (const key of ['title', 'group', 'description', 'url', 'cover']) {
    assert(item[key], `${item.id} の ${key} がありません`);
  }
  assert(item.author || item.illustrator, `${item.id} に著者もイラストもありません`);
  assert(Array.isArray(item.tags) && item.tags.length > 0, `${item.id} のタグがありません`);
  assert(/^https:\/\/www\.amazon\.co\.jp\/dp\/[0-9A-Z]{10}$/.test(item.url), `${item.id} のAmazonリンクの形が違います`);
  assert(/^https:\/\/m\.media-amazon\.com\/images\/I\//.test(item.cover), `${item.id} の表紙画像の場所が違います`);
});
assert(items.filter((item) => item.group === '1').length === 18, '①が18冊ではありません');
assert(items.filter((item) => item.group === '2').length === 9, '②が9冊ではありません');
assert(items.filter((item) => item.group === '3').length === 8, '③が8冊ではありません');

// 好きなものの絞り込みボタンは、どれを押しても1冊以上出ること
const interestValues = [...html.matchAll(/data-filter-group="interest" data-filter="([^"]+)"/g)].map((m) => m[1]);
assert(interestValues.length >= 6, '好きなものの絞り込みが足りません');
for (const value of interestValues) {
  assert(items.some((item) => item.tags.includes(value)), `「${value}」で絞ると0冊になります`);
}

// 見た目のルール（toko-video-22 と同じ）
assert(html.includes('--body-mobile: 16px'), 'スマホ本文16pxの指定がありません');
assert(html.includes('--body-desktop: 17px'), 'PC本文17pxの指定がありません');
assert(html.includes('line-height: 1.9'), '行間1.9の指定がありません');
assert(!html.includes('box-shadow:'), 'box-shadowを使っています');
assert(html.includes('border-radius: 24px'), '子ども向けカードの角丸がありません');
assert(!html.includes('text-wrap: balance') && !html.includes('text-wrap: pretty'), '日本語に不向きなtext-wrapを使っています');
assert(html.includes('overflow-wrap: break-word'), '長い文章の安全な折り返し指定がありません');
assert(html.includes('M+PLUS+Rounded+1c'), '丸ゴシック見出しフォントがありません');
assert(html.includes('--turquoise: #23B7C8'), 'ターコイズの基調色がありません');
assert(html.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), 'スマホの2列表示がありません');
assert(html.includes('loading="lazy"'), '画像の遅延読み込みがありません');
assert(html.includes('is-fallback'), '表紙が読めないときの代わりの表示がありません');
for (const size of [...html.matchAll(/font-size:\s*(\d+)px/g)].map((m) => Number(m[1]))) {
  assert(size >= 14, `14px未満の文字指定があります: ${size}px`);
}

// PDFの言葉（はじめに・おわりに・署名・表記）
for (const phrase of [
  'トコの絵本棚', '至極の35冊', '英語絵本3000冊以上を',
  '我が家の3000冊以上の蔵書の中から',
  '大事なのは、お子さんに、大好きな英語絵本を作ること。',
  '絵本育児は親から子への最高のプレゼント。',
  '一人でも多くの方にその想いが届きますように。',
  '絵本詳細・リンクはこちらも見てね',
  'Read &amp; Talk 主宰',
  '© Read &amp; Talk 2026', '無断転載・複製を禁じます'
]) {
  assert(html.includes(phrase), `「${phrase}」がありません`);
}
assert(html.includes('https://www.notion.so/124c2b28c247803abd13fe3481a53c07'), 'PDFのQRと同じNotionリンクがありません');

// 使わない記号・絵文字（CSSとJSを除いた文章部分で確かめる）
const text = html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<script>[\s\S]*?<\/script>/, '');
assert(!/[“”]/.test(text), 'ちょんちょん（“ ”）が残っています');
assert(!/[*＊]/.test(text), 'アスタリスクが残っています');
assert(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{266A}-\u{266B}]/u.test(text), '絵文字・音符記号が残っています');

for (const required of ['searchInput', 'groupFilters', 'interestFilters', 'resultCount', 'emptyState', 'resetFilters']) {
  assert(html.includes(`id="${required}"`), `${required} がありません`);
}
for (const fn of ['applyFilters', 'renderItems', 'resetAllFilters']) {
  assert(html.includes(`function ${fn}`), `${fn} がありません`);
}

// 一番上（絵本BEST50と同じ、写真＋木の枠＋紙のカード）
assert(html.includes('src="assets/fv-hero.webp"') && html.includes('class="hero-card"'), '一番上の写真とカードがありません');
assert(html.includes('fetchpriority="high"'), '一番上の画像の優先読み込み指定がありません');
assert(fs.existsSync(path.join(root, 'assets', 'fv-hero.webp')), 'assets/fv-hero.webp がありません');

// 前回（toko-video-22）と同じ文字サイズ・大きさ
for (const rule of [
  'h1 { margin-bottom: 20px; font-size: 32px; }',
  'h2 { margin-bottom: 20px; font-size: 26px; }',
  'h3 { margin-bottom: 12px; font-size: 18px; }',
  'h1 { font-size: 40px; }', 'h2 { font-size: 30px; }', 'h3 { font-size: 20px; }',
  '.book-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
  '.book-card__head { padding: 24px 24px 16px; }',
  'grid-template-columns: 88px 1fr',
  '.book-card__title { font-size: 16px; line-height: 1.45; }',
  '.meta-list { padding: 0 12px 8px; font-size: 14px; line-height: 1.65; }',
  'font-size: 20px; font-weight: 800; text-align: right;'
]) {
  assert(html.includes(rule), `前回と同じ指定になっていません: ${rule}`);
}

// 公開用 dist/ は index.html と画像だけで、手元と同じ中身
const distFiles = fs.readdirSync(distDir, { recursive: true }).filter((name) => !path.basename(name).startsWith('.')).sort();
assert(JSON.stringify(distFiles) === JSON.stringify(['assets', 'assets/fv-hero.webp', 'index.html']), `dist/ に余計なものがあります: ${distFiles.join(', ')}`);
assert(fs.readFileSync(path.join(distDir, 'index.html'), 'utf8') === html, 'dist/index.html が index.html と違います');

console.log('PASS: 35冊（①18・②9・③8）、PDFとの照合、表示ルール、検索機能、公開用フォルダを確認しました');
