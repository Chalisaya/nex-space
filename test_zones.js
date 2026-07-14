const TILE_SIZE = 32;
function getZone(worldX, worldY) {
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    const priv = tileY >= 28 && tileY <= 34 && tileX >= 1 && tileX <= 12;
    if (priv) return 'meeting_room';
    if (tileX >= 1 && tileX <= 15 && tileY >= 1 && tileY <= 7) return 'balcony_4';
    if (tileX >= 21 && tileX <= 30 && tileY >= 1 && tileY <= 9) return 'stairs';
    if (tileX >= 25 && tileX <= 30 && tileY >= 12 && tileY <= 16) return 'bathroom';
    if (tileX >= 34 && tileX <= 38 && tileY >= 17 && tileY <= 33) return 'balcony_3';
    return 'public';
}

const tests = [
    { name: 'Spawn work area (12,12)', x: 12*32+16, y: 12*32+16, expect: 'public' },
    { name: 'Balcony 4 center (7,4)', x: 7*32+16, y: 4*32+16, expect: 'balcony_4' },
    { name: 'Stairs center (25,5)', x: 25*32+16, y: 5*32+16, expect: 'stairs' },
    { name: 'Bathroom center (27,14)', x: 27*32+16, y: 14*32+16, expect: 'bathroom' },
    { name: 'Meeting room center (6,30)', x: 6*32+16, y: 30*32+16, expect: 'meeting_room' },
    { name: 'Balcony 3 center (36,25)', x: 36*32+16, y: 25*32+16, expect: 'balcony_3' },
    { name: 'Work area right (20,15)', x: 20*32+16, y: 15*32+16, expect: 'public' },
    { name: 'Counter gap (7,8)', x: 7*32+16, y: 8*32+16, expect: 'public' },
    { name: 'Meeting door (7,27)', x: 7*32+16, y: 27*32+16, expect: 'public' },
    { name: 'Void area (16,30)', x: 16*32+16, y: 30*32+16, expect: 'public' },
    { name: 'Outside building (35,5)', x: 35*32+16, y: 5*32+16, expect: 'public' },
    // Proximity chat test: same zone vs different zone
    { name: 'Player A in meeting (5,29)', x: 5*32+16, y: 29*32+16, expect: 'meeting_room' },
    { name: 'Player B outside meeting (5,26)', x: 5*32+16, y: 26*32+16, expect: 'public' },
];

let pass = 0, fail = 0;
tests.forEach(t => {
    const result = getZone(t.x, t.y);
    const ok = result === t.expect;
    if (ok) pass++; else fail++;
    console.log((ok ? 'PASS' : 'FAIL') + ' | ' + t.name + ' => ' + result + (ok ? '' : ' (expected: ' + t.expect + ')'));
});

console.log('\n--- Proximity Chat Scenario ---');
const playerA = getZone(5*32+16, 29*32+16);
const playerB = getZone(5*32+16, 26*32+16);
console.log('Player A zone: ' + playerA);
console.log('Player B zone: ' + playerB);
console.log('Same zone? ' + (playerA === playerB));
console.log('A in private? ' + (playerA !== 'public'));
console.log('=> Proximity result: ' + (playerA !== playerB ? 'DISCONNECTED (correct!)' : 'connected'));

console.log('\nTotal: ' + pass + ' PASS, ' + fail + ' FAIL');
