# DFA Minimizer

A website that minimizes a deterministic finite automaton (DFA) and shows every step, so the method can be followed and learned, not just the answer. In English, French and Arabic.

**Try it live:** https://rim0x.github.io/dfa-minimizer/

![A DFA of 6 states and the minimal DFA of 4 states, drawn as diagrams](docs/diagrams.png)

![The table of pairs of states, with the reason for each mark](docs/pairs.png)

## What it does

- Checks the DFA: every missing or wrong arrow is listed in plain words.
- Removes the states that can't be reached from the start.
- Fills the table of pairs round by round, and says why each pair is marked.
- Merges the equivalent states, and gives the table of the minimal DFA.
- Tests a word: its path is shown in both DFAs, with the answer.
- Draws the DFA before and after. States that merge have the same colour.
- Includes four examples, such as binary numbers divisible by 6.

## How the method works

1. A state that no path from the start can reach never matters, so it is removed.
2. Two states differ if one accepts and the other does not. These pairs are marked in round 0.
3. Two states also differ if a symbol sends them to a pair already marked. This is repeated until a round marks nothing.
4. The pairs left are equivalent, so they become one state.

## Next

- [ ] Show the path of a word on the diagram
- [ ] Export the minimal DFA as an image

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

They minimize 2,000 random DFAs, and check that each result accepts exactly the same words and that nothing is left to merge. They also check the examples, the reason given for each mark, the three languages and the diagrams.

## How it is organised

| File | Job |
| --- | --- |
| `index.html` | The page |
| `style.css` | The look |
| `js/app.js` | Reads the table and reacts to the buttons |
| `js/dfa.js` | Rules about DFAs and the examples, with no HTML |
| `js/minimize.js` | The minimization, with no HTML |
| `js/word.js` | Reads a word with a DFA, with no HTML |
| `js/steps.js` | Shows the steps |
| `js/diagram.js` | Draws the diagrams |
| `js/i18n.js` | Every text in three languages |
| `test/` | The tests |
