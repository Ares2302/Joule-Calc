import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    calculateJoule,
    calculateInverseVelocity,
    calculateMOA,
    calculateChronographStats,
    formatJoule,
    isOverJouleLimit,
} from '../src/modules/calculators.js';

const approx = (actual, expected, tolerance = 1e-9) => {
    assert.ok(Math.abs(actual - expected) <= tolerance,
        `atteso circa ${expected}, ottenuto ${actual}`);
};

test('joule: 0,20 g a 100 m/s = 1,00 J', () => {
    approx(calculateJoule(0.20, 100, false), 1.0);
    assert.equal(formatJoule(calculateJoule(0.20, 100, false)), '1.000');
});

test('joule: unità imperiali (grani e fps)', () => {
    // 3,086 grani ≈ 0,20 g; 328,084 fps ≈ 100 m/s
    approx(calculateJoule(3.086, 328.084, true), 1.0, 0.001);
});

test('joule: input non validi rifiutati', () => {
    for (const [peso, velocita] of [[0, 100], [-0.2, 100], [0.2, 0], [NaN, 100], [0.2, Infinity]]) {
        assert.throws(() => calculateJoule(peso, velocita, false));
    }
});

test('velocità inversa: 1 J con 0,20 g = 100 m/s', () => {
    const { mps, fps } = calculateInverseVelocity(1, 0.20, false);
    approx(mps, 100);
    approx(fps, 100 / 0.3048);
    assert.throws(() => calculateInverseVelocity(0, 0.2, false));
    assert.throws(() => calculateInverseVelocity(1, -0.2, false));
});

test('limite 1 J: avviso solo sopra, tre decimali vicino al limite', () => {
    assert.equal(isOverJouleLimit(0.999), false);
    assert.equal(isOverJouleLimit(1.0), false);
    assert.equal(isOverJouleLimit(1.001), true);
    assert.equal(formatJoule(0.996), '0.996');
    assert.equal(formatJoule(1.004), '1.004');
    assert.equal(formatJoule(0.5), '0.50');
    assert.equal(formatJoule(2.5), '2.50');
});

test('MOA: colpo basso a destra = alza e verso sinistra (positivi)', () => {
    const { elevation, windage } = calculateMOA({
        isMrad: false, distance: 100, drop: 2.9089, drift: 2.9089,
        dropDirection: 'Down', driftDirection: 'Right', clickValue: 0.25,
    });
    approx(elevation.value, 1);
    approx(elevation.clicks, 4);
    assert.equal(elevation.direction, 'up');
    approx(windage.value, 1);
    assert.equal(windage.direction, 'left');
});

test('MOA: colpo alto a sinistra = abbassa e verso destra (negativi)', () => {
    const { elevation, windage } = calculateMOA({
        isMrad: false, distance: 100, drop: 2.9089, drift: 2.9089,
        dropDirection: 'Up', driftDirection: 'Left', clickValue: 0.25,
    });
    approx(elevation.value, -1);
    approx(elevation.clicks, -4);
    assert.equal(elevation.direction, 'down');
    approx(windage.value, -1);
    assert.equal(windage.direction, 'right');
});

test('MOA/MRAD: deviazioni negative ribaltano la direzione', () => {
    const moa = calculateMOA({
        isMrad: false, distance: 50, drop: -2.9089, drift: -2.9089,
        dropDirection: 'Down', driftDirection: 'Right', clickValue: 0.5,
    });
    approx(moa.elevation.value, -2);
    assert.equal(moa.elevation.direction, 'down');
    approx(moa.windage.value, -2);
    assert.equal(moa.windage.direction, 'right');

    // 10 cm a 100 m = 1 MRAD; negativo = correzione opposta.
    const mrad = calculateMOA({
        isMrad: true, distance: 100, drop: -10, drift: 20, clickValue: 0.1,
    });
    approx(mrad.elevation.value, -1);
    approx(mrad.elevation.clicks, -10);
    approx(mrad.windage.value, 2);
    approx(mrad.windage.clicks, 20);
});

test('MOA: una sola deviazione, l\'altra resta zero senza direzione', () => {
    const { elevation, windage } = calculateMOA({
        isMrad: true, distance: 40, drop: 8, drift: 0, clickValue: 0.1,
    });
    approx(elevation.value, 2);
    assert.deepEqual(windage, { value: 0, clicks: 0, direction: 'none' });
});

test('MOA: input non validi rifiutati', () => {
    const base = { isMrad: false, distance: 100, drop: 5, drift: 0, clickValue: 0.25 };
    assert.throws(() => calculateMOA({ ...base, distance: 0 }));
    assert.throws(() => calculateMOA({ ...base, distance: NaN }));
    assert.throws(() => calculateMOA({ ...base, clickValue: 0 }));
    assert.throws(() => calculateMOA({ ...base, drop: 0, drift: 0 }));
    assert.throws(() => calculateMOA({ ...base, drop: NaN }));
});

test('cronografo: media, min, max, scarto e deviazione standard', () => {
    const stats = calculateChronographStats([98, 100, 102]);
    assert.equal(stats.count, 3);
    approx(stats.mean, 100);
    assert.equal(stats.min, 98);
    assert.equal(stats.max, 102);
    assert.equal(stats.range, 4);
    approx(stats.stdDev, 2); // deviazione standard campionaria
});

test('cronografo: un solo tiro e serie non valide', () => {
    const stats = calculateChronographStats([99.5]);
    approx(stats.mean, 99.5);
    assert.equal(stats.stdDev, 0);
    assert.throws(() => calculateChronographStats([]));
    assert.throws(() => calculateChronographStats([100, 0]));
    assert.throws(() => calculateChronographStats([100, NaN]));
    assert.throws(() => calculateChronographStats('100'));
});
