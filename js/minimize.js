// The minimization itself, with no HTML. Every function returns the steps,
// not only the answer, so the page can show how the answer was found.

// The table stores one entry per pair. The order of the two states does not
// matter, so (q1, q2) and (q2, q1) must give the same key.
export function pairKey(a, b, states) {
  return states.indexOf(a) < states.indexOf(b) ? JSON.stringify([a, b]) : JSON.stringify([b, a]);
}

// Step 1. Follows the arrows from the start state.
// States that are never met cannot change the answer, so they are removed.
export function findReachable(dfa) {
  const met = [dfa.start];
  // "met" grows while we read it: each new state is visited in its turn.
  for (const state of met) {
    for (const symbol of dfa.alphabet) {
      const target = dfa.transitions[state][symbol];
      if (!met.includes(target)) met.push(target);
    }
  }
  return {
    reachable: dfa.states.filter((state) => met.includes(state)),
    unreachable: dfa.states.filter((state) => !met.includes(state)),
  };
}

// Step 2. Marks the pairs of states that can be told apart.
// Returns a list of rounds. Each round is a list of marks:
//   round 0:     { pair, accepting }    one state accepts and the other does not
//   next rounds: { pair, symbol, to }   the symbol leads to a pair already marked
export function markPairs(states, dfa) {
  const pairs = [];
  for (let i = 0; i < states.length; i++) {
    for (let j = i + 1; j < states.length; j++) pairs.push([states[i], states[j]]);
  }

  const marked = new Set();
  const rounds = [];

  const first = [];
  for (const [a, b] of pairs) {
    const aAccepts = dfa.accepting.includes(a);
    const bAccepts = dfa.accepting.includes(b);
    if (aAccepts !== bAccepts) first.push({ pair: [a, b], accepting: aAccepts ? a : b });
  }
  rounds.push(first);
  for (const mark of first) marked.add(pairKey(...mark.pair, states));

  while (true) {
    const round = [];
    for (const [a, b] of pairs) {
      if (marked.has(pairKey(a, b, states))) continue;
      for (const symbol of dfa.alphabet) {
        const to = [dfa.transitions[a][symbol], dfa.transitions[b][symbol]];
        if (to[0] !== to[1] && marked.has(pairKey(...to, states))) {
          round.push({ pair: [a, b], symbol, to });
          break; // one reason is enough
        }
      }
    }
    if (round.length === 0) break;
    rounds.push(round);
    // Added only now, so a round uses the marks of earlier rounds and not its own.
    for (const mark of round) marked.add(pairKey(...mark.pair, states));
  }

  const equivalent = pairs.filter(([a, b]) => !marked.has(pairKey(a, b, states)));
  return { rounds, equivalent };
}

// Step 3. Puts equivalent states in the same group.
export function groupStates(states, equivalent) {
  const same = new Set(equivalent.map(([a, b]) => pairKey(a, b, states)));
  const groups = [];
  for (const state of states) {
    const group = groups.find((members) => same.has(pairKey(members[0], state, states)));
    if (group) group.push(state);
    else groups.push([state]);
  }
  return groups;
}

// A state alone keeps its name. A group is written {q1, q2}.
// Names cannot contain a comma, so this never clashes with another state.
export function groupName(group) {
  return group.length === 1 ? group[0] : `{${group.join(", ")}}`;
}

// Each group becomes one state. All its members go to the same groups,
// so the arrows of the first member are enough.
export function mergeGroups(groups, dfa) {
  const nameOf = (state) => groupName(groups.find((group) => group.includes(state)));
  return {
    states: groups.map(groupName),
    alphabet: dfa.alphabet,
    start: nameOf(dfa.start),
    accepting: groups.filter((group) => dfa.accepting.includes(group[0])).map(groupName),
    transitions: Object.fromEntries(
      groups.map((group) => [
        groupName(group),
        Object.fromEntries(
          dfa.alphabet.map((symbol) => [symbol, nameOf(dfa.transitions[group[0]][symbol])]),
        ),
      ]),
    ),
  };
}

// All the steps together. The DFA must be valid (see validate in dfa.js).
export function minimize(dfa) {
  const { reachable, unreachable } = findReachable(dfa);
  const { rounds, equivalent } = markPairs(reachable, dfa);
  const groups = groupStates(reachable, equivalent);
  return { reachable, unreachable, rounds, equivalent, groups, minimal: mergeGroups(groups, dfa) };
}
