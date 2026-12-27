#!/usr/bin/env node
/**
 * 구글 독스 원고 → 텍스트·이미지 추출 (소식지 작성 보조)
 *
 * 사용법:
 *   node scripts/fetch-google-doc.js <공유 링크 또는 문서 ID>
 *
 * 예시:
 *   node scripts/fetch-google-doc.js "https://docs.google.com/document/d/XXXX/edit?usp=sharing"
 *
 * 전제:
 *   문서 공유 설정이 "링크가 있는 모든 사용자 보기"여야 한다.
 *   (비공개 문서는 구글 로그인 페이지가 내려와 여기서 읽을 수 없다.)
 *
 * 하는 일:
 *   1. 문서를 docx로 내보내 임시 폴더에 풀고
 *   2. 제목/단락/이미지/링크를 문서 순서대로 출력
 *   3. 본문 이미지를 private/gdoc-import/{docId}/images/ 로 복사
 *      → scripts/download-newsletter-images.js 에 그 경로를 넘겨 WebP로 변환
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

const [input] = process.argv.slice(2);

if (!input) {
  console.error('사용법: node scripts/fetch-google-doc.js <구글 독스 공유 링크 또는 문서 ID>');
  process.exit(1);
}

function extractDocId(value) {
  const fromUrl = value.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (fromUrl) return fromUrl[1];
  if (/^[a-zA-Z0-9_-]+$/.test(value)) return value;
  return null;
}

const docId = extractDocId(input);
if (!docId) {
  console.error(`오류: 구글 독스 링크 또는 문서 ID를 해석할 수 없습니다: ${input}`);
  process.exit(1);
}

const exportUrl = `https://docs.google.com/document/d/${docId}/export?format=docx`;
const outDir = path.join(ROOT, 'private', 'gdoc-import', docId);
const imagesDir = path.join(outDir, 'images');

function decodeXml(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function stripTags(xml) {
  return decodeXml(xml.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

async function downloadDocx() {
  let res;
  try {
    res = await fetch(exportUrl, { signal: AbortSignal.timeout(60_000) });
  } catch (err) {
    throw new Error(`다운로드 실패: ${err.message}`);
  }

  if (!res.ok) {
    throw new Error(
      `내보내기 실패 (HTTP ${res.status}). 문서 공유 설정이 "링크가 있는 모든 사용자 보기"인지 확인하세요.`
    );
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(
      '구글 로그인 페이지가 내려왔습니다. 링크 공유 설정을 "링크가 있는 모든 사용자 보기"로 바꾼 뒤 다시 실행하세요.'
    );
  }

  return Buffer.from(await res.arrayBuffer());
}

function parseRels(relsXml) {
  const rels = new Map();
  const re = /<Relationship\b([^>]*)\/?>/g;
  let m;
  while ((m = re.exec(relsXml))) {
    const id = m[1].match(/\bId="([^"]+)"/);
    const target = m[1].match(/\bTarget="([^"]+)"/);
    if (id && target) rels.set(id[1], target[1]);
  }
  return rels;
}

function parseDocument(documentXml, rels) {
  const lines = [];
  const usedImages = [];
  const seenImages = new Set();

  const paragraphRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
  let pm;

  const tokenRe =
    /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<a:blip\b[^>]*\br:embed="([^"]+)"[^>]*\/?>|<w:br\b[^>]*\/>|<w:tab\b[^>]*\/>/g;

  while ((pm = paragraphRe.exec(documentXml))) {
    const pXml = pm[1];

    const styleMatch = pXml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
    const style = styleMatch ? styleMatch[1] : '';
    const isList = /<w:numPr\b/.test(pXml);

    let text = '';
    let tokens = [];
    let tm;
    tokenRe.lastIndex = 0;
    while ((tm = tokenRe.exec(pXml))) {
      if (tm[1] !== undefined) {
        text += decodeXml(tm[1]);
      } else if (tm[2] !== undefined) {
        const target = rels.get(tm[2]);
        if (target) tokens.push({ type: 'image', target });
      } else if (tm[0].startsWith('<w:br')) {
        text += '\n';
      } else if (tm[0].startsWith('<w:tab')) {
        text += ' ';
      }
    }
    text = text.trim();

    const headingMatch = style.match(/^Heading(\d)$/);
    if (text) {
      if (headingMatch) {
        lines.push(`[H${headingMatch[1]}] ${text}`);
      } else if (isList) {
        lines.push(`- ${text}`);
      } else {
        lines.push(text);
      }
    }

    for (const token of tokens) {
      if (token.type === 'image') {
        const fileName = path.basename(token.target);
        const idx = usedImages.length + 1;
        usedImages.push(fileName);
        if (!seenImages.has(fileName)) seenImages.add(fileName);
        lines.push(`[IMAGE ${idx}] ${fileName}`);
      }
    }

    const linkRe = /<w:hyperlink\b[^>]*\br:id="([^"]+)"[^>]*>([\s\S]*?)<\/w:hyperlink>/g;
    let lm;
    while ((lm = linkRe.exec(pXml))) {
      const target = rels.get(lm[1]);
      const label = stripTags(lm[2]);
      if (target) lines.push(`[LINK] ${label || target} → ${target}`);
    }
  }

  return { lines, seenImages };
}

async function main() {
  console.log(`\n구글 독스 문서 가져오기: ${docId}`);

  const buf = await downloadDocx();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'alf-gdoc-'));
  const docxPath = path.join(tmpRoot, 'doc.docx');
  const extractDir = path.join(tmpRoot, 'docx');

  try {
    fs.writeFileSync(docxPath, buf);
    fs.mkdirSync(extractDir, { recursive: true });

    try {
      execFileSync('unzip', ['-q', '-o', docxPath, '-d', extractDir], { stdio: 'pipe' });
    } catch (err) {
      throw new Error(`docx 압축 해제 실패: ${err.message}`);
    }

    const documentPath = path.join(extractDir, 'word', 'document.xml');
    if (!fs.existsSync(documentPath)) {
      throw new Error('docx 안에서 word/document.xml을 찾지 못했습니다.');
    }
    const documentXml = fs.readFileSync(documentPath, 'utf8');

    const relsPath = path.join(extractDir, 'word', '_rels', 'document.xml.rels');
    const rels = fs.existsSync(relsPath)
      ? parseRels(fs.readFileSync(relsPath, 'utf8'))
      : new Map();

    const { lines, seenImages } = parseDocument(documentXml, rels);

    fs.rmSync(imagesDir, { recursive: true, force: true });
    fs.mkdirSync(imagesDir, { recursive: true });

    const mediaDir = path.join(extractDir, 'word', 'media');
    const copied = [];
    if (fs.existsSync(mediaDir)) {
      for (const name of fs.readdirSync(mediaDir)) {
        if (name.startsWith('.')) continue;
        const dest = path.join(imagesDir, name);
        fs.copyFileSync(path.join(mediaDir, name), dest);
        copied.push(dest);
      }
    }

    console.log('\n──── 문서 본문 ────\n');
    console.log(lines.join('\n\n'));
    console.log('\n──── 추출된 이미지 ────\n');

    if (copied.length === 0) {
      console.log('(이미지 없음)');
    } else {
      for (const file of copied) {
        console.log(path.relative(ROOT, file));
      }
      if (seenImages.size < copied.length) {
        console.log(
          `\n참고: 문서에 배치되지 않은 이미지 파일도 함께 복사됐습니다 (본문 참조 ${seenImages.size}장 / 파일 ${copied.length}장).`
        );
      }
      console.log(
        `\nWebP 변환 예시:\n  node scripts/download-newsletter-images.js <뉴스레터 id> ${copied
          .map((f) => `"${path.relative(ROOT, f)}"`)
          .join(' ')}`
      );
    }

    // 다른 임시 파일은 남기지 않는다
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  } catch (err) {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    throw err;
  }
}

main().catch((err) => {
  console.error(`오류: ${err.message}`);
  process.exit(1);
});
