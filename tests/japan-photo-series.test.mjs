import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

const photoDir = new URL('../src/photos/2025-japan/', import.meta.url);
const expected = [
  ['usj-hogwarts-castle.jpg', '环球影城霍格沃茨城堡（暗角效果）'],
  ['dusk-roller-coaster.jpg', '黄昏下的过山车剪影'],
  ['palm-tree-silhouette.jpg', '棕榈树剪影'],
  ['evening-lake.jpg', '傍晚的湖面'],
  ['sunset-roller-coaster.jpg', '日落和过山车'],
  ['kobe-harbor.jpg', '神户港'],
  ['building-near-kobe-port-tower.jpg', '神户港塔附近的建筑'],
  ['ikuta-shrine-gate.jpg', '生田神社的楼门'],
  ['ikuta-shrine.jpg', '生田神社'],
  ['kiyomizu-niomon-gate.jpg', '清水寺仁王门和撑伞的人群'],
  ['moss-wall-vermilion-eaves.jpg', '青苔石墙和朱红屋檐'],
  ['three-story-pagoda.jpg', '三重塔'],
  ['koi-pond.jpg', '池塘里的锦鲤'],
  ['green-water.jpg', '绿色水面'],
  ['maple-branches.jpg', '枫叶枝条'],
  ['kiyomizu-stage-woodwork.jpg', '清水舞台的木结构和新绿'],
  ['hydrangeas.jpg', '绣球花'],
  ['rain-chain-kyoto-tower.jpg', '锁链雨水槽和远处的京都塔'],
  ['clouds-over-kamo-river.jpg', '鸭川上空的云'],
  ['kyoto-city-overlook.jpg', '俯瞰京都市区'],
  ['vermilion-brackets.jpg', '朱红斗拱的细节'],
  ['pagoda-from-below.jpg', '三重塔仰拍'],
];

test('2025 Japan series matches its 22 captioned photos and fifth hero', async () => {
  const series = JSON.parse(await readFile(new URL('series.json', photoDir), 'utf8'));
  assert.equal(series.photos[4].hero, true);
  assert.equal(series.photos.filter((photo) => photo.hero === true).length, 1);
  assert.deepEqual(series.photos.map(({ file, caption }) => ({ file, caption })), expected.map(([file, caption]) => ({ file, caption })));

  const files = (await readdir(photoDir)).filter((file) => file.endsWith('.jpg')).sort();
  assert.deepEqual(files, expected.map(([file]) => file).sort());
  for (const file of files) {
    const bytes = await readFile(new URL(file, photoDir));
    assert.ok(bytes.length > 2, `${file} is empty`);
    assert.equal(bytes[0], 0xff, `${file} is not a JPEG`);
    assert.equal(bytes[1], 0xd8, `${file} is not a JPEG`);
  }
});
