// Reads a word with a DFA, with no HTML.

// Cuts what the user typed into symbols. With symbols of one character, "0110"
// is enough. With longer ones, such as "left", they are separated: "left up".
// Returns { symbols, unknown }, where "unknown" is not in the alphabet.
export function parseWord(text, alphabet) {
  const short = alphabet.every((symbol) => [...symbol].length === 1);
  const parts = short ? [...text.replace(/[\s,،]/g, "")] : text.split(/[\s,،]+/);
  const symbols = parts.filter((part) => part !== "");
  const unknown = [...new Set(symbols.filter((symbol) => !alphabet.includes(symbol)))];
  return { symbols, unknown };
}

// Follows one arrow per symbol. The path has one state more than the word,
// because it begins with the start state.
export function followWord(dfa, symbols) {
  const path = [dfa.start];
  for (const symbol of symbols) {
    const current = path[path.length - 1];
    path.push(dfa.transitions[current][symbol]);
  }
  return { path, accepted: dfa.accepting.includes(path[path.length - 1]) };
}
