-- Composite a candidate over an explicit rectangle of a baseline review image.
local baseline = assert(app.open(assert(app.params.baseline, "baseline PNG is required")))
local candidate = assert(app.open(assert(app.params.candidate, "candidate PNG is required")))
local output = assert(app.params.output, "review output PNG is required")
assert(output:lower():match("%.png$") and not app.fs.isFile(output), "choose an unused PNG output")
assert(#baseline.frames == 1 and #candidate.frames == 1 and
  baseline.colorMode == ColorMode.RGB and candidate.colorMode == ColorMode.RGB,
  "expected single-frame RGB/RGBA images")

local x, y = tonumber(app.params.x), tonumber(app.params.y)
local width, height = tonumber(app.params.width), tonumber(app.params.height)
assert(x and y and width and height and x % 1 == 0 and y % 1 == 0 and
  width % 1 == 0 and height % 1 == 0 and x >= 0 and y >= 0 and width > 0 and height > 0 and
  x + width <= baseline.width and y + height <= baseline.height,
  "review rectangle must be inside the baseline")

-- Optional dot grid: the candidate comes at 1/pixelScale of the rectangle and each of its
-- pixels becomes a pixelScale x pixelScale block, like a baseline drawn on a coarser grid.
local pixelScale = tonumber(app.params.pixelScale or "1")
assert(pixelScale and pixelScale % 1 == 0 and pixelScale >= 1 and width % pixelScale == 0 and height % pixelScale == 0 and
  x % pixelScale == 0 and y % pixelScale == 0, "pixelScale must be a positive integer dividing the rectangle and its position")
local fullFrame = pixelScale == 1 and candidate.width == baseline.width and candidate.height == baseline.height
assert(fullFrame or (candidate.width * pixelScale == width and candidate.height * pixelScale == height),
  "candidate must match the baseline or the review rectangle (divided by pixelScale)")
local feather = tonumber(app.params.feather or "0")
assert(feather and feather % 1 == 0 and feather >= 0 and feather * 2 < math.min(width, height),
  "feather must be a non-negative integer smaller than half the review rectangle")
local color = app.pixelColor
-- Optional hard alpha for transparent sheets: below the threshold a pixel becomes fully
-- transparent, otherwise fully opaque.
local alphaThreshold = app.params.alphaThreshold and tonumber(app.params.alphaThreshold)
assert(app.params.alphaThreshold == nil or (alphaThreshold and alphaThreshold % 1 == 0 and alphaThreshold >= 1 and alphaThreshold <= 255),
  "alphaThreshold must be an integer from 1 to 255")
-- Optional soft alpha for sheets whose edges are anti-aliased: alpha below the floor becomes
-- fully transparent, alpha within the floor of 255 fully opaque; edges between keep their alpha.
local alphaFloor = app.params.alphaFloor and tonumber(app.params.alphaFloor)
assert(app.params.alphaFloor == nil or (alphaFloor and alphaFloor % 1 == 0 and alphaFloor >= 1 and alphaFloor <= 255 and not alphaThreshold),
  "alphaFloor must be an integer from 1 to 255, without alphaThreshold")
local function blend(originalPixel, candidatePixel, weight)
  local function channel(read)
    return math.floor(read(originalPixel) * (1 - weight) + read(candidatePixel) * weight + 0.5)
  end
  return color.rgba(channel(color.rgbaR), channel(color.rgbaG), channel(color.rgbaB), channel(color.rgbaA))
end
local candidateX = fullFrame and x or 0
local candidateY = fullFrame and y or 0

local original = Image(baseline.spec)
original:drawSprite(baseline, 1)
local edits = Image(candidate.spec)
edits:drawSprite(candidate, 1)
local result = Sprite(baseline.width, baseline.height, ColorMode.RGB)
local image = result.layers[1]:cel(1).image
image:drawImage(original)
local changed = 0
for row = y, y + height - 1 do
  for column = x, x + width - 1 do
    local pixel = edits:getPixel(candidateX + (column - x) // pixelScale, candidateY + (row - y) // pixelScale)
    local old = original:getPixel(column, row)
    if alphaFloor and color.rgbaA(pixel) < alphaFloor then
      pixel = color.rgba(0, 0, 0, 0)
    elseif alphaFloor and color.rgbaA(pixel) > 255 - alphaFloor then
      pixel = color.rgba(color.rgbaR(pixel), color.rgbaG(pixel), color.rgbaB(pixel), 255)
    elseif alphaThreshold then
      if color.rgbaA(pixel) < alphaThreshold then
        pixel = color.rgba(0, 0, 0, 0)
      else
        pixel = color.rgba(color.rgbaR(pixel), color.rgbaG(pixel), color.rgbaB(pixel), 255)
      end
    end
    if feather > 0 then
      local edge = math.min(column - x, x + width - 1 - column, row - y, y + height - 1 - row)
      pixel = blend(old, pixel, math.min(1, edge / feather))
    end
    if pixel ~= old then
      image:drawPixel(column, row, pixel)
      changed = changed + 1
    end
  end
end
assert(changed > 0, "candidate has no changes inside the review rectangle")
assert(result:saveCopyAs(output), "could not write review PNG")
print("Changed pixels inside review rectangle: " .. changed)

local saved = assert(app.open(output), "could not reopen review PNG")
assert(saved.width == baseline.width and saved.height == baseline.height, "review dimensions differ")
local savedImage = Image(saved.spec)
savedImage:drawSprite(saved, 1)
local inside = 0
for pixel in savedImage:pixels() do
  if pixel() ~= original:getPixel(pixel.x, pixel.y) then
    assert(pixel.x >= x and pixel.x < x + width and pixel.y >= y and pixel.y < y + height,
      "review PNG changed pixels outside the rectangle")
    inside = inside + 1
  end
end
assert(inside > 0, "the exported review has no changes")
print("Verified review: inside=" .. inside .. " outside=0")
