// _src/books.json（PDFと照合した本文）と、とこさんのNotionのAmazonリンク・表紙画像をまとめて index.html と dist/ を作る
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = (name) => path.join(root, '_src', name);
const books = JSON.parse(fs.readFileSync(src('books.json'), 'utf8'));
const notion = JSON.parse(fs.readFileSync(src('notion_rows.json'), 'utf8'));
const NOTION_URL = 'https://www.notion.so/124c2b28c247803abd13fe3481a53c07?pvs=4';

const normalize = (title) => title.toLowerCase().replace(/[^a-z]/g, '');
const merged = books.map((book) => {
  const row = notion[book.id - 1];
  if (normalize(row.title) !== normalize(book.title)) {
    throw new Error(`Notionの並びと合いません: ${book.id} ${book.title} / ${row.title}`);
  }
  const asin = row.link.match(/\/dp\/([0-9A-Z]{10})/)[1];
  return {
    ...book,
    url: `https://www.amazon.co.jp/dp/${asin}`,
    cover: row.img[0][0]
  };
});

const json = '[\n' + merged.map((item) => '  ' + JSON.stringify(item)).join(',\n') + '\n]';
const html = fs.readFileSync(src('template.html'), 'utf8')
  .replace('__BOOK_DATA__', json)
  .replace('__NOTION_URL__', NOTION_URL);

fs.writeFileSync(path.join(root, 'index.html'), html);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), html);
fs.cpSync(path.join(root, 'assets'), path.join(root, 'dist', 'assets'), { recursive: true });
console.log(`BUILD: ${merged.length}冊を index.html と dist/index.html に書き出しました`);
