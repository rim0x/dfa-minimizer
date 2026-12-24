# DFA Minimizer

A website that will minimize a deterministic finite automaton (DFA) and show every step, so the method can be followed and learned, not just the answer. Work in progress: today it lets you enter a DFA and checks it.

## What works today

- Enter the states and the alphabet, separated by commas.
- Fill in the transition table, and mark the start state and the accepting states.
- Check the DFA: every missing or wrong arrow is listed in plain words.
- Load an example of 6 states that can be reduced to 4.

## Next

- [ ] Draw the DFA as a diagram
- [ ] Remove the states that can't be reached from the start
- [ ] Show the table of pairs of states, and mark the ones that can be told apart, step by step
- [ ] Merge the equivalent states and draw the minimal DFA
- [ ] French and Arabic

## Run it

The page uses JavaScript modules, so it needs a small local server instead of a double-click on `index.html`:

```
python3 -m http.server
```

Then open http://localhost:8000. The Live Server extension for VS Code works too.

## Tests

With Node.js 20 or newer, and nothing to install:

```
npm test
```

## How it is organised

| File | Job |
| --- | --- |
| `index.html` | The page |
| `style.css` | The look |
| `js/app.js` | Builds the table and shows the results |
| `js/dfa.js` | Rules about DFAs, with no HTML |
| `test/` | Tests for `js/dfa.js` |


## Next

- [ ] Remove the states that can't be reached from the start
- [ ] Show the table of pairs of states, and mark the ones that can be told apart, step by step
- [ ] Merge the equivalent states and show the minimal DFA
- [ ] Draw the DFA before and after as diagrams
- [ ] Add more example automata
- [ ] Export the minimal DFA as an image
- [ ] French and Arabic
