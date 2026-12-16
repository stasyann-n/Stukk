import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const { module: { beginSwipe, measureSwipe } } = await runnerImport('/src/components/swipeGesture.ts')
const point = (clientX, timeStamp, clientY = 0) => ({ clientX, clientY, timeStamp })
const start = (width = 320) => beginSwipe({ ...point(0, 0), pointerId: 1 }, width)

test('slow swipes use the width of the card and cap rotation in either direction', () => {
  for (const sign of [-1, 1]) {
    const narrow = measureSwipe(start(260), point(sign * 80, 400))
    const wide = measureSwipe(start(380), point(sign * 80, 400))
    assert.equal(narrow.accept, true)
    assert.equal(wide.accept, false)
    assert.equal(narrow.choice, sign === -1 ? 'skip' : 'knock')
    assert.ok(sign * wide.angle > 0 && sign * wide.angle < 9)
    assert.ok(wide.progress > 0 && wide.progress < 1)
    const far = measureSwipe(start(), point(sign * 800, 900, 200))
    assert.deepEqual([far.angle, far.progress, far.y], [sign * 9, 1, 22])
  }
})

test('a flick needs recent speed, deliberate travel and no pull back towards the centre', () => {
  for (const sign of [-1, 1]) {
    assert.equal(measureSwipe(start(), point(sign * 30, 16)).accept, false)
    assert.equal(measureSwipe(start(), point(sign * 60, 45)).accept, true)
    const held = start()
    measureSwipe(held, point(sign * 60, 45))
    assert.equal(measureSwipe(held, point(sign * 60, 220)).accept, false)
    const reversed = start()
    measureSwipe(reversed, point(sign * 110, 28))
    assert.equal(measureSwipe(reversed, point(sign * 65, 55)).accept, false)
  }
})

test('a tap stays a tap and a vertical start cannot turn into a knock', () => {
  const gesture = start()
  measureSwipe(gesture, point(3, 20, 4))
  assert.equal(gesture.axis, undefined)
  measureSwipe(gesture, point(9, 50, 28))
  assert.equal(gesture.axis, 'y')
  assert.equal(measureSwipe(gesture, point(175, 170, 44)).accept, false)
  assert.equal(measureSwipe(start(), point(120, 80, 125)).accept, false)
})
