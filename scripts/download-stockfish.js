const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const FILES = [
  {
    url: 'https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish-nnue-16.js',
    dest: 'public/stockfish/stockfish-nnue-16.js',
  },
  {
    url: 'https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish-nnue-16.wasm',
    dest: 'public/stockfish/stockfish-nnue-16.wasm',
  },
];

async function download(url, dest) {
  const dir = path.dirname(dest);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(dest)) {
    console.log(`✓ Already exists: ${dest}`);
    return;
  }

  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;

    const file = fs.createWriteStream(dest);
    protocol
      .get(url, (res) => {
        if (res.statusCode === 302 || res.statusCode === 301) {
          https.get(res.headers.location, (r) => r.pipe(file));
        } else {
          res.pipe(file);
        }
        file.on('finish', () => {
          file.close();
          console.log(`✓ Downloaded: ${dest}`);
          resolve();
        });
      })
      .on('error', (e) => {
        fs.unlink(dest, () => {});
        reject(e);
      });
  });
}

(async () => {
  console.log('Downloading Stockfish engine...');
  for (const f of FILES) {
    try {
      await download(f.url, f.dest);
    } catch (err) {
      console.error(`✗ Failed to download ${f.url}:`, err.message);
    }
  }
  console.log('Done!');
})();
