// Coordinates are CSS pixels. Distances scale with the card rather than the viewport.
type Point = { clientX: number; clientY: number; timeStamp: number }
type Gesture = {
  id: number
  start: Point
  threshold: number
  recent: Point[]
  axis?: 'x' | 'y'
}

function point({ clientX, clientY, timeStamp }: Point): Point {
  return { clientX, clientY, timeStamp }
}

const slop = 8

export function beginSwipe(event: Point & { pointerId: number }, width: number): Gesture {
  const start = point(event)
  return {
    id: event.pointerId, start, recent: [start],
    threshold: Math.max(68, Math.min(112, width * 0.30)),
  }
}

export function measureSwipe(gesture: Gesture, event: Point) {
  const x = event.clientX - gesture.start.clientX
  const y = event.clientY - gesture.start.clientY
  const horizontal = Math.abs(x) > Math.abs(y) * 1.25
  // Once scrolling wins, a diagonal end to the same gesture cannot send a knock.
  if (!gesture.axis && Math.hypot(x, y) >= slop) gesture.axis = horizontal ? 'x' : 'y'

  const recent = gesture.recent
  while (recent.length && event.timeStamp - recent[0].timeStamp > 90) recent.shift()
  const first = recent[0] ?? event
  const speed = (event.clientX - first.clientX) / Math.max(16, event.timeStamp - first.timeStamp)
  recent.push(point(event))

  const progress = Math.min(1, Math.abs(x) / gesture.threshold)
  // A fast pull back into the safe zone cancels, even if the average speed is high.
  const returning = recent.some((sample) => (sample.clientX - event.clientX) * Math.sign(x) > slop)
  const flick = !returning && progress >= 0.55 && Math.sign(x) * speed >= 0.65
  return {
    x, y: Math.max(-22, Math.min(y * 0.22, 22)),
    angle: Math.sign(x) * 9 * Math.min(1, Math.abs(x) / (gesture.threshold * 1.5)),
    progress, choice: x < 0 ? 'skip' as const : 'knock' as const,
    accept: gesture.axis === 'x' && horizontal && (progress === 1 || flick),
  }
}
