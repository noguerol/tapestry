import { Tapestry, MAX_SHAPES_PER_FRAME } from '../tapestry.js';
import { sanitizeState, generateDefaults } from '../schema.js';

let pass = 0, fail = 0;
const check = (name, cond) => { console.log((cond ? 'PASS' : 'FAIL') + ' | ' + name); cond ? pass++ : fail++; };

const evil = { canvasW: 1e9, canvasH: '800', fillDx: 1, title: 'x'.repeat(500), prim: 'hacker', repeatMode: 'bogus', unknownKey: 42, size: 'not-a-number' };
const clean = sanitizeState(evil);
check('canvasW clamped to 4096', clean.canvasW === 4096);
check('canvasH coerced to 800', clean.canvasH === 800);
check('title truncated to 120', clean.title.length === 120);
check('prim rejected', clean.prim === undefined);
check('repeatMode rejected', clean.repeatMode === undefined);
check('unknown key dropped', clean.unknownKey === undefined);
check('non-numeric size dropped', clean.size === undefined);
check('valid colors preserved', sanitizeState({ bgColor: '#1a1a18' }).bgColor === '#1a1a18');
check('invalid color rejected', sanitizeState({ bgColor: 'red;url(x)' }).bgColor === undefined);

const engine = Object.create(Tapestry.prototype);
const base = { ...generateDefaults(), canvasW: 800, canvasH: 800, repeatMode: 'fill', fillDx: 1, fillDy: 1, size: 87, tileDist: 0, rotation: 0, tileOrient: 0 };
const fillPts = engine.getPositions({ ...base });
check(`fill dx=1 count (${fillPts.length}) <= 4000`, fillPts.length <= 4000);
check('fill dx=1 covers full canvas width', fillPts.some(p => p[0] <= 10) && fillPts.some(p => p[0] >= 790));

const tilePts = engine.getPositions({ ...base, repeatMode: 'tile', size: 2, tileDist: 0 });
check(`tile size=2 count (${tilePts.length}) <= 4000`, tilePts.length <= 4000);

const norm = engine.getPositions({ ...base, repeatMode: 'fill', fillDx: 90, fillDy: 90 });
check(`fill dx=90 count (${norm.length}) ~ 144`, norm.length >= 100 && norm.length <= 200);
check('circular N=12', engine.getPositions({ ...base, repeatMode: 'circular', circN: 12, circR: 58, circOffset: 0 }).length === 12);
check('linear N=7', engine.getPositions({ ...base, repeatMode: 'linear', linN: 7, linSpacing: 90, linAngle: 0 }).length === 7);
check('curve N=12', engine.getPositions({ ...base, repeatMode: 'curve', crvN: 12, crvLength: 300, crvAngle: 0, crvAmp: 120, crvWaves: 2 }).length === 12);

const e2 = Object.create(Tapestry.prototype); e2.S = generateDefaults(); e2.animState = {};
e2.setAnim('rotation', { mode: 'evil-mode', animMin: NaN, animMax: Infinity, step: -5 });
check('setAnim mode coerced to loop', e2.animState.rotation.mode === 'loop');
check('setAnim NaN coerced to 0', e2.animState.rotation.animMin === 0);
check('setAnim step clamped > 0', e2.animState.rotation.step > 0);
e2.setAnim('rotation', { mode: 'off' });
check('setAnim off deletes state', e2.animState.rotation === undefined);

// Even bigger canvas (4096x4096, dx=1) must still be bounded
const big = engine.getPositions({ ...base, canvasW: 4096, canvasH: 4096, fillDx: 1, fillDy: 1 });
check(`4096^2 fill dx=1 count (${big.length}) <= 4000`, big.length <= 4000);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
