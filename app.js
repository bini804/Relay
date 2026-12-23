const scenario = [
  {type:'write', node:'A',value:'Draft'},
  {type:'syncAll'},
  {type:'toggle',pair:'AC'},
  {type:'toggle',pair:'BC'},
  {type:'write',node:'A',value:'Published'},
  {type:'write',node:'C',value:'Revised'},
  {type:'sync',pair:'AB'}
];
const coords = {A:[75,146],B:[275,36],C:[475,146]};
let events = [], state = emptyState();
function diagram() {
  const edges = pairs.map(edge => {
    const [x,y] = coords[edge[0]], [u,v] = coords[edge[1]];
    const live = state.links[edge];
    return '<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+
      '" stroke-width="4" stroke="'+(live?'#20846d':'#c46439')+
      '" stroke-dasharray="'+(live?'none':'9 6')+'"/>'+
      '<text x="'+(x+u)/2+'" y="'+((y+v)/2-12)+'">'+(live?'Open':'Cut')+'</text>';
  });
  return '<svg role="img" aria-label="Network links" viewBox="0 0 550 185" text-anchor="middle">'+
    edges.join('') + nodes.map(n => '<g transform="translate('+coords[n].join(' ')+')">'+
      '<circle r="28" fill="#153f37"/><text fill="white" y="7" font-size="21">'+n+'</text></g>').join('')+'</svg>';
}
function describe(e) {
  if (e.type === 'write') return e.node+' wrote “'+e.value+'”';
  if (e.type === 'syncAll') return 'Sync connected nodes';
  return (e.type === 'toggle'?'Toggle ':'Sync ')+e.pair;
}
function render() {
  const copies = nodes.map(n => state.stores[n]);
  const same = new Set(copies.map(v => JSON.stringify(v))).size === 1;
  const conflicts = copies.filter(v => v.length > 1).length;
  const active = pairs.filter(p => state.links[p]).length;
  $('link').textContent = state.links[$('pair').value] ? 'Cut link' : 'Reconnect';
  $('undo').disabled = !events.length;
  const hint = conflicts ? 'Write a resolved value on a node holding both versions, then sync all connected nodes.' :
    same ? 'All replicas match. Write different values on A and C before syncing to create a conflict.' :
    active < 2 ? 'A node is isolated. Reconnect a cut link, then sync connected nodes.' :
    'Sync connected nodes to exchange all known versions.';
  $('output').innerHTML = stats([['Copies',same?'Equal':'Differ'],['Open links',active+'/3'],['Conflict nodes',conflicts]])+
    diagram()+'<div class="nodes">'+nodes.map(n => {
      const versions = state.stores[n];
      return '<article><div class="row"><b>Node '+n+'</b><span class="tag '+(versions.length>1?'conflict':'')+'">'+
        (versions.length>1?'Conflict':versions.length?'Stored':'Empty')+'</span></div>'+
        versions.map(v => '<div class="version">'+escapeText(v.value)+'<br><small>['+v.clock.join(', ')+']</small></div>').join('')+'</article>';
    }).join('')+'</div><small>Clock order · A, B, C</small><p>'+hint+'</p>'+
    '<details open><summary>Event history · '+events.length+'</summary>'+
    events.map((e,i) => '<div class="row"><small>'+ (i+1) +'</small> '+escapeText(describe(e))+'</div>').reverse().join('')+'</details>';
}
function commit(event) {
  attempt(() => {
    if (events.length >= 250) throw Error('Export and start empty after 250 events.');
    state = apply(state,event);
    events.push(event);
    render();
  });
}
function load(sequence) {
  $('error').textContent = '';
  events = sequence.slice();
  state = replay(events);
  render();
}
$('pair').onchange = render;
$('write').onclick = () => commit({type:'write',node:$('node').value,value:$('value').value});
$('sync').onclick = () => commit({type:'sync',pair:$('pair').value});
$('link').onclick = () => commit({type:'toggle',pair:$('pair').value});
$('all').onclick = () => commit({type:'syncAll'});
$('undo').onclick = () => load(events.slice(0,-1));
$('clear').onclick = () => load([]);
$('reset').onclick = () => {
  $('pair').value = 'BC';
  $('node').value = 'A';
  $('value').value = 'Confirmed';
  load(scenario);
};
$('export').onclick = () => download({events,state});
$('reset').click();
