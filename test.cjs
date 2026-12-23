'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {apply,replay,dominates,merge,emptyState} = require('./engine.js');
const write = (node,value) => ({type:'write',node,value});
const toggle = pair => ({type:'toggle',pair});
const sync = {type:'syncAll'};
const branches = [write('A','base'),sync,write('A','one'),write('C','two')];
test('causal comparison is strict and partial', () => {
  assert.ok(dominates([1,2,0],[1,1,0]));
  assert.ok(!dominates([1,0,0],[1,0,0]));
  assert.ok(!dominates([2,0,0],[1,0,1]));
});
test('write leaves previous state untouched', () => {
  const before = emptyState();
  const after = apply(before,write('A','draft'));
  assert.deepEqual(before,emptyState());
  assert.deepEqual(after.stores.A[0].clock,[1,0,0]);
});
test('partition blocks direct and indirect propagation', () => {
  const state = replay([toggle('AC'),toggle('BC'),write('C','isolated'),sync]);
  assert.deepEqual(state.stores.A,[]);
  assert.throws(() => apply(state,{type:'sync',pair:'BC'}));
});
test('two hops carry data across a connected graph', () => {
  const {stores} = replay([toggle('AC'),write('C','new'),sync]);
  assert.deepEqual(stores.A,stores.C);
});
test('concurrent writes survive anti-entropy', () => {
  const {stores} = replay([...branches,sync]);
  assert.equal(stores.B.length,2);
  assert.deepEqual(stores.A,stores.C);
});
test('resolution covers both histories', () => {
  const {stores} = replay([...branches,sync,write('B','fixed'),sync]);
  assert.deepEqual(stores.A,[{clock:[2,1,1],value:'fixed'}]);
});
test('merge is associative, commutative and idempotent', () => {
  const {A,B,C} = replay(branches).stores;
  assert.deepEqual(merge(A,A),A);
  assert.deepEqual(merge(A,C),merge(C,A));
  assert.deepEqual(merge(merge(A,B),C),merge(A,merge(B,C)));
});
test('rejects inconsistent clocks', () => {
  const item = {clock:[1,0,0],value:'a'};
  assert.throws(() => merge([item],[{...item,value:'b'}]));
});
