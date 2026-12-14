import { CanvasTexture, SRGBColorSpace } from 'three'

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
  ctx.fill()
}

/** Draws the black film edge, sprocket holes and frame number as an alpha overlay. */
export function createFrameTexture(number) {
  const w = 640
  const h = 480
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, w, h)

  const x = 38
  const y = 66
  const pw = w - 76
  const ph = h - 132

  // Transparent window for the photograph.
  ctx.clearRect(x, y, pw, ph)
  ctx.strokeStyle = 'rgba(243, 242, 240, 0.22)'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, pw, ph)

  // Sprocket holes.
  ctx.fillStyle = '#E8E4DA'
  const holeW = 27
  const holeH = 16
  const gap = 31
  for (let hx = 22; hx < w - 24; hx += holeW + gap) {
    roundedRect(ctx, hx, 20, holeW, holeH, 4)
    roundedRect(ctx, hx, h - 36, holeW, holeH, 4)
  }

  // Frame number + edge markings.
  ctx.fillStyle = '#E8E4DA'
  ctx.font = '500 21px "JetBrains Mono", monospace'
  ctx.fillText(String(number), 40, h - 15)

  ctx.fillStyle = 'rgba(243, 242, 240, 0.55)'
  ctx.font = '500 12px "JetBrains Mono", monospace'
  ctx.fillText('MAREK 400TX', w - 172, h - 16)

  ctx.fillStyle = 'rgba(243, 242, 240, 0.4)'
  ctx.font = '500 11px "JetBrains Mono", monospace'
  ctx.fillText('400 ISO', 40, 55)
  ctx.fillText('35MM', w - 82, 55)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
