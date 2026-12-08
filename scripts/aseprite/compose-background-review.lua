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

-- Optional colour limit for small sprites drawn with a few colours: the candidate's visible
-- colours are reduced to at most maxColors, then each pixel takes the nearest.
local maxColors = app.params.maxColors and tonumber(app.params.maxColors)
assert(app.params.maxColors == nil or (maxColors and maxColors % 1 == 0 and maxColors >= 1 and maxColors <= 256),
  "maxColors must be an integer from 1 to 256")
local paletteSize = 0
if maxColors then
  local visibleFrom = alphaThreshold or alphaFloor or 1
  local samples, seen = {}, {}
  for pixel in edits:pixels() do
    local value = pixel()
    if color.rgbaA(value) >= visibleFrom then
      local key = (color.rgbaR(value) // 8) * 1024 + (color.rgbaG(value) // 8) * 32 + color.rgbaB(value) // 8
      if not seen[key] then
        seen[key] = { color.rgbaR(value), color.rgbaG(value), color.rgbaB(value), n = 0 }
        samples[#samples + 1] = seen[key]
      end
      seen[key].n = seen[key].n + 1
    end
  end
  assert(#samples > 0, "the candidate has no visible pixels to reduce")
  -- Palette: start from the most common colour, add the colour farthest from every chosen one
  -- (so a small accent such as a glow line is kept), then refine with a few k-means passes
  -- weighted by how often each colour appears.
  local function distance(a, b) return (a[1] - b[1]) ^ 2 + (a[2] - b[2]) ^ 2 + (a[3] - b[3]) ^ 2 end
  local best = samples[1]
  for _, sample in ipairs(samples) do if sample.n > best.n then best = sample end end
  local palette = { { best[1], best[2], best[3] } }
  while #palette < maxColors and #palette < #samples do
    local far, farDistance = nil, -1
    for _, sample in ipairs(samples) do
      local near = math.huge
      for _, entry in ipairs(palette) do near = math.min(near, distance(sample, entry)) end
      if near > farDistance then far, farDistance = sample, near end
    end
    palette[#palette + 1] = { far[1], far[2], far[3] }
  end
  for _ = 1, 8 do
    local sums = {}
    for index = 1, #palette do sums[index] = { 0, 0, 0, 0 } end
    for _, sample in ipairs(samples) do
      local pick, pickDistance = 1, math.huge
      for index, entry in ipairs(palette) do
        local d = distance(sample, entry)
        if d < pickDistance then pick, pickDistance = index, d end
      end
      local sum = sums[pick]
      for c = 1, 3 do sum[c] = sum[c] + sample[c] * sample.n end
      sum[4] = sum[4] + sample.n
    end
    for index, sum in ipairs(sums) do
      if sum[4] > 0 then
        palette[index] = { math.floor(sum[1] / sum[4] + 0.5), math.floor(sum[2] / sum[4] + 0.5), math.floor(sum[3] / sum[4] + 0.5) }
      end
    end
  end
  paletteSize = #palette
  for pixel in edits:pixels() do
    local value = pixel()
    local r, g, b = color.rgbaR(value), color.rgbaG(value), color.rgbaB(value)
    local best, bestDistance = palette[1], math.huge
    for _, entry in ipairs(palette) do
      local distance = (r - entry[1]) ^ 2 + (g - entry[2]) ^ 2 + (b - entry[3]) ^ 2
      if distance < bestDistance then best, bestDistance = entry, distance end
    end
    pixel(color.rgba(best[1], best[2], best[3], color.rgbaA(value)))
  end
end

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
if maxColors then print("Reduced colours: " .. paletteSize) end
print("Verified review: inside=" .. inside .. " outside=0")
