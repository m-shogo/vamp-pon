-- Frame a generated subject like its neighbours in a sheet row, so a replaced cell keeps the
-- animation's size and ground line. The neighbour cells (left and right of the target, wrapping
-- within the row) give the target width, bottom and horizontal centre of the opaque area; the
-- output is the input cropped and padded so that, scaled to the cell size, the subject lands there.
local input = assert(app.params.input, "input PNG is required")
local baselinePath = assert(app.params.baseline, "baseline sheet is required")
local output = assert(app.params.output, "output PNG is required")
assert(output:lower():match("%.png$") and not app.fs.isFile(output), "choose an unused PNG output")
local x, y = tonumber(app.params.x), tonumber(app.params.y)
local width, height = tonumber(app.params.width), tonumber(app.params.height)
local alphaMin = tonumber(app.params.alphaMin or "128")
assert(x and y and width and height and width > 0 and height > 0 and alphaMin, "cell rectangle is required")

local function flat(path)
  local sprite = assert(app.open(path))
  assert(#sprite.frames == 1 and sprite.colorMode == ColorMode.RGB, "expected a single-frame RGB/RGBA image")
  local image = Image(sprite.spec)
  image:drawSprite(sprite, 1)
  return image
end
local alpha = app.pixelColor.rgbaA
-- Opaque bounds of a rectangle: left, right, bottom (inclusive), or nil when empty.
local function bounds(image, rx, ry, rw, rh)
  local left, right, top, bottom
  for py = ry, ry + rh - 1 do
    for px = rx, rx + rw - 1 do
      if alpha(image:getPixel(px, py)) >= alphaMin then
        left = math.min(left or px, px)
        right = math.max(right or px, px)
        top = math.min(top or py, py)
        bottom = math.max(bottom or py, py)
      end
    end
  end
  if not left then return nil end
  return { left = left - rx, right = right - rx, top = top - ry, bottom = bottom - ry }
end

local baseline = flat(baselinePath)
assert(x + width <= baseline.width and y + height <= baseline.height and baseline.width % width == 0, "cell must tile the sheet row")
local columns = baseline.width // width
local column = x // width
local targets = {}
for _, offset in ipairs({ -1, 1 }) do
  local neighbour = ((column + offset) % columns) * width
  local found = bounds(baseline, neighbour, y, width, height)
  if found then targets[#targets + 1] = found end
end
assert(#targets > 0, "no neighbour cell has an opaque subject")
local targetWidth, targetBottom, targetCentre = 0, 0, 0
for _, found in ipairs(targets) do
  targetWidth = targetWidth + (found.right - found.left + 1) / #targets
  targetBottom = targetBottom + found.bottom / #targets
  targetCentre = targetCentre + (found.left + found.right + 1) / 2 / #targets
end

local source = flat(input)
local subject = assert(bounds(source, 0, 0, source.width, source.height), "the input has no opaque subject")
local scale = targetWidth / (subject.right - subject.left + 1) -- cell pixels per input pixel
local frameWidth = math.floor(width / scale + 0.5)
local frameHeight = math.floor(height / scale + 0.5)
local left = math.floor((subject.left + subject.right + 1) / 2 - targetCentre / scale + 0.5)
local top = math.floor(subject.bottom + 1 - (targetBottom + 1) / scale + 0.5)
assert(subject.left >= left and subject.right < left + frameWidth and subject.top >= top and subject.bottom < top + frameHeight,
  "the fitted subject does not fit inside the cell")
local framed = Image(frameWidth, frameHeight, ColorMode.RGB)
framed:clear(app.pixelColor.rgba(0, 0, 0, 0))
framed:drawImage(source, Point(-left, -top))
local result = Sprite(frameWidth, frameHeight, ColorMode.RGB)
result.layers[1]:cel(1).image:drawImage(framed)
assert(result:saveCopyAs(output), "could not write framed PNG")
print(string.format("Fitted subject: scale=%.4f width=%.1f bottom=%.1f centre=%.1f frame=%dx%d", scale, targetWidth, targetBottom, targetCentre, frameWidth, frameHeight))
