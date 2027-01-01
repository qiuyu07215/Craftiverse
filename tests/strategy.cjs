// Same public, read-only decisions for unit tests and the browser click-through.
function choose(C, s) {
  const f = s.battle;
  if (!f) return null;
  if (C.anger(s).unlocked && f.rage >= C.anger(s).cap) return 'act:rage';
  const choices = f.hand.map((id, i) => ({ id, i, ...C.preview(s, id) })).filter(p => !p.reason);
  const prep = choices.find(p => ['boost', 'charge'].includes(p.id));
  if (prep) return 'play:' + prep.i;
  const attack = choices.filter(p => p.damage > 0).sort((a,b) => b.damage - a.damage)[0];
  const block = choices.find(p => p.block);
  const heal = choices.find(p => p.id === 'bread' || p.id === 'meal');
  const loss = C.intent(s).loss;
  if (heal && (f.hp + 12 <= C.equipment(s).hp || loss >= f.hp)) return 'play:' + heal.i;
  if (attack && attack.damage >= f.enemy) return 'play:' + attack.i;
  if (block && (loss >= 10 || (loss > 0 && (!attack || attack.damage === 1)))) return 'play:' + block.i;
  return attack ? 'play:' + attack.i : 'act:end';
}
function step(C, s) {
  const [action, key] = choose(C, s).split(':');
  return action === 'play' ? C.act(s, 'play', +key) : C.act(s, key);
}
module.exports = { choose, step };
