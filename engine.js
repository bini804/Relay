'use strict';
const nodes = ['A','B','C'];
const pairs = ['AB','BC','AC'];

function emptyState() {
  return {stores:{A:[],B:[],C:[]}, links:{AB:true,BC:true,AC:true}};
}

function dominates(a,b) {
  return a.every((v,i) => v >= b[i]) && a.some((v,i) => v > b[i]);
}

// Keep the maximal antichain and sort by clock for deterministic comparison.
function merge(left,right) {
  const unique = new Map();
  for (const version of left.concat(right)) {
    const id = version.clock.join(',');
    if (unique.has(id) && unique.get(id).value !== version.value)
      throw Error('Two distinct writes share a clock.');
    unique.set(id,version);
  }
  const versions = Array.from(unique.values());
  return versions.filter(v => !versions.some(u => dominates(u.clock,v.clock)))
    .sort((a,b) => a.clock.join(',').localeCompare(b.clock.join(',')));
}

function apply(state,event) {
  const {type,node,value,pair} = event;
  const stores = {...state.stores}, links = {...state.links};
  function exchange(edge) {
    const [a,b] = edge;
    stores[a] = stores[b] = merge(stores[a],stores[b]);
  }
  if (type === 'write') {
    if (!nodes.includes(node) || typeof value !== 'string' || !value.trim() || value.length > 60)
      throw Error('Enter a value with 1–60 characters.');
    const clock = nodes.map((_,i) => Math.max(0,...stores[node].map(v => v.clock[i])));
    clock[nodes.indexOf(node)]++;
    stores[node] = [{clock,value:value.trim()}];
  } else if (type === 'syncAll') {
    // A connected path has at most two edges in this three-node graph.
    for (let round=0; round<2; round++)
      for (const edge of pairs) if (links[edge]) exchange(edge);
  } else if (pairs.includes(pair) && type === 'toggle') {
    links[pair] = !links[pair];
  } else if (pairs.includes(pair) && type === 'sync') {
    if (!links[pair]) throw Error('Reconnect this pair before syncing.');
    exchange(pair);
  } else throw Error('Invalid operation.');
  return {stores,links};
}

function replay(events) {
  return events.reduce(apply,emptyState());
}
if (typeof module !== 'undefined') module.exports = {merge, dominates, apply, replay, emptyState};
