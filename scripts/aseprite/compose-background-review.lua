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

local fullFrame = candidate.width == baseline.width and candidate.height == baseline.height
assert(fullFrame or (candidate.width == width and candidate.height == height),
  "candidate must match the baseline or the review rectangle")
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
    local pixel = edits:getPixel(candidateX + column - x, candidateY + row - y)
    if pixel ~= original:getPixel(column, row) then
      image:drawPixel(column, row, pixel)
      changed = changed + 1
    end
  end
end
assert(changed > 0, "candidate has no changes inside the review rectangle")
assert(result:saveCopyAs(output), "could not write review PNG")
print("Changed pixels inside review rectangle: " .. changed)
