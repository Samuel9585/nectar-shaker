/**
 * 把 H5 的规则和配方同步进微信小游戏目录。
 * 小游戏工程不能引用自己文件夹以外的文件，所以这里做一份副本。
 * 源文件仍是 src/engine.js 和 config/game-config.json，H5 页面不改。
 * 图片同时拷贝 jpg / webp：微信画布优先用 jpg 更稳。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'minigame');

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

copyFile(path.join(root, 'src/engine.js'), path.join(out, 'js/engine.js'));

const config = fs.readFileSync(path.join(root, 'config/game-config.json'), 'utf8');
fs.mkdirSync(path.join(out, 'config'), { recursive: true });
fs.writeFileSync(
  path.join(out, 'config/game-config.js'),
  `// 由 scripts/sync-minigame.mjs 从 config/game-config.json 生成，不要手改。\nexport default ${config.trimEnd()};\n`,
);

// 邀请码：H5 读线上 JSON，小游戏把同一份名单打包进代码（request 域名要备案，github.io 加不进去）。
const invite = JSON.parse(fs.readFileSync(path.join(root, 'public/invite-codes.json'), 'utf8'));
fs.writeFileSync(
  path.join(out, 'config/invite-codes.js'),
  `// 由 scripts/sync-minigame.mjs 从 public/invite-codes.json 生成，不要手改。\nexport default ${JSON.stringify(invite.codes, null, 2)};\n`,
);

function copyAssetTree(from, to) {
  for (const name of fs.readdirSync(from)) {
    const src = path.join(from, name);
    if (fs.statSync(src).isDirectory()) {
      copyAssetTree(src, path.join(to, name));
    } else if (/\.(webp|jpg|jpeg|png)$/i.test(name)) {
      copyFile(src, path.join(to, name));
    }
  }
}

copyAssetTree(path.join(root, 'public/assets'), path.join(out, 'assets'));

console.log('minigame shared files synced');
