// Offline bake. Keep the existing tree and cloth atlas dimensions and UVs.
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const fs = require('node:fs');
const image = file => loadImage(__dirname + '/' + file);
const canvas = (w,h) => createCanvas(w,h).getContext('2d');
function save(g,file,q) {
  let data = g.canvas.toBuffer('image/webp',q);
  // The cloth atlas is numeric data. Preserve the game's simple VP8 header without an ICC profile.
  if (file === 'fabrics' && data.toString('ascii',12,16) === 'VP8X') {
    let i = 12;
    while (i < data.length && data.toString('ascii',i,i+4) !== 'VP8 ') {
      const size = data.readUInt32LE(i+4);
      i += 8 + size + (size & 1);
    }
    if (i >= data.length) throw Error('Missing cloth VP8 frame');
    data = Buffer.concat([data.subarray(0,12),data.subarray(i)]);
    data.writeUInt32LE(data.length-8,4);
  }
  fs.writeFileSync('public/' + file + '.webp',data);
}
(async () => {
  const trees = canvas(1920,640);
  trees.drawImage(await image('source/firs.webp'),0,0);
  // One regular tree and one snow-laden tree use the new portrait.
  const fir = await image('source/fir.png');
  for (const x of [640,1280]) {
    trees.clearRect(x,0,320,640);
    trees.drawImage(fir,x+37,0,230,640);
  }
  save(trees,'firs',60);
  const fabric = canvas(3072,512);
  fabric.drawImage(await image('source/fabrics.webp'),0,0);
  // Keep the photographed height and blend in the new square reinforcement grid.
  fabric.globalAlpha = .55;
  fabric.drawImage(await image('ripstop-base.png'),0,0,512,512,256,256,256,256);
  save(fabric,'fabrics',61);
  const hill = canvas(1536,512);
  hill.drawImage(await image('source/dawn.png'),0,0,1536,512);
  save(hill,'art/dawn',78);
  const snow = canvas(512,256);
  for (const [i,id] of ['groom','powder'].entries()) snow.drawImage(await image(id+'-normal.png'),i*256,0,256,256);
  save(snow,'art/snowgrain',88);
  const rail = canvas(256,256);
  rail.drawImage(await image('steel-base.png'),0,0,256,256);
  save(rail,'art/brushed',84);
})();
