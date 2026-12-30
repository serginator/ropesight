# Ropesight

Ring one bell in a church tower. The computer rings the others.

**Try it: https://serginator.js.org/ropesight/**

English ringers do not play tunes. Each bell turns a full circle, so it is slow, and it can move only one place from one row to the next. Ringers use that limit to ring the bells in every order they can, and they never repeat a row. *Ropesight* is their word for seeing which rope to follow.

## Open it

- Open <https://serginator.js.org/ropesight/>.
- Or double-click `dist/ropesight.html`. It is one file.
- Or run `npm start` and open <http://localhost:8178>.

There are no dependencies. The page loads two fonts from Google Fonts, and it also works without them.

## Things to try

1. Choose **Plain hunt** and press **Only listen**. Watch the blue line.
2. Ring it. Press the space bar when the white bar touches your number.
3. Set **Help** to "Rope only". Now you must use the ropes.
4. Set **Your bell sounds** to "After its swing". This is closer to a real tower, and much harder.
5. Write your own method. The page tells you if a row comes twice.
6. Ring a method with nine blows in ten in the right place. A board goes up on the far wall.

## How it works

| File | Purpose |
| --- | --- |
| `src/changes.js` | Rows, place notation, methods, and the test for a repeated row |
| `src/band.js` | When each bell sounds, whom to follow, and your score |
| `src/bells.js` | Bell sound, made from ten partials for each bell |
| `src/chamber.js` | The room and the ropes |
| `src/line.js` | The rows on the board, and the long picture of a course |
| `src/app.js` | The page |

After a change, run `npm test` and `npm run build`.

## What the tests check

- Plain Bob Doubles, Plain Bob Minor, Grandsire, Kent and Cambridge match the [Central Council tables](http://methods.cccbr.org.uk/), change by change.
- Stedman gives the lead head that [CompLib](https://complib.org/method/27834) publishes.
- The long piece has all 720 orders of six bells, once each. A search found its calls. I did not compare it with published compositions.
- A wrong calling and a false method are both caught.

## What is not real

- The other ringers are perfect, and they do not wait for you.
- The rope follows the equation of a pendulum, but I chose its speed and height to look right.
- Nobody who rings bells has tried this page.

## License

[MIT](LICENSE)
