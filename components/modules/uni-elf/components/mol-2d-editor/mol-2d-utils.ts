export function getBox(coordinates: Array<{ x_0: number; y_0: number }>) {
  return coordinates.reduce(
    (rect, coord) => {
      if (coord.x_0 === 0 && coord.y_0 === 0) return rect
      rect.x1 = rect.x1 || coord.x_0
      rect.x2 = rect.x2 || coord.x_0
      rect.y1 = rect.y1 || coord.y_0
      rect.y2 = rect.y2 || coord.y_0
      if (coord.x_0 < rect.x1) rect.x1 = coord.x_0
      if (coord.x_0 > rect.x2) rect.x2 = coord.x_0
      if (coord.y_0 < rect.y1) rect.y1 = coord.y_0
      if (coord.y_0 > rect.y2) rect.y2 = coord.y_0
      return rect
    },
    { x1: 0, x2: 0, y1: 0, y2: 0 },
  )
}

