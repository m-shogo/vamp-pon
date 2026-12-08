-- Make the plain background of an opaque original transparent, for sheets that need alpha.
-- An original that already has transparency is left alone ("Already transparent").
-- Otherwise the background must be one or two flat colours (a fill or a drawn
-- checkerboard) covering the image border; it is removed only where it connects to the
-- border, so matching colours inside the subject stay. Anything else is an error, never a guess.
local input = assert(app.params.input, "input PNG is required")
local output = assert(app.params.output, "output PNG is required")
assert(output:lower():match("%.png$") and not app.fs.isFile(output), "choose an unused PNG output")
local tolerance = tonumber(app.params.tolerance or "40")
assert(tolerance and tolerance >= 1 and tolerance <= 128, "tolerance must be from 1 to 128")

local sprite = assert(app.open(input))
assert(#sprite.frames == 1 and sprite.colorMode == ColorMode.RGB, "expected a single-frame RGB/RGBA image")
local image = Image(sprite.spec)
image:drawSprite(sprite, 1)
local width, height = image.width, image.height
local color = app.pixelColor
local R, G, B, A = color.rgbaR, color.rgbaG, color.rgbaB, color.rgbaA

local clear = 0
for pixel in image:pixels() do
  if A(pixel()) < 128 then clear = clear + 1 end
end
if clear > width * height * 0.005 then
  print("Already transparent: " .. clear)
  return
end

-- Border pixels, and their most common colours (quantised to 16 levels per channel).
local border = {}
for x = 0, width - 1 do
  border[#border + 1] = image:getPixel(x, 0)
  border[#border + 1] = image:getPixel(x, height - 1)
end
for y = 1, height - 2 do
  border[#border + 1] = image:getPixel(0, y)
  border[#border + 1] = image:getPixel(width - 1, y)
end
local function near(pixel, key)
  return math.abs(R(pixel) - key[1]) <= tolerance and math.abs(G(pixel) - key[2]) <= tolerance and
    math.abs(B(pixel) - key[3]) <= tolerance
end
local function dominant(skip)
  local counts, best, bestCount = {}, nil, 0
  for _, pixel in ipairs(border) do
    if not (skip and near(pixel, skip)) then
      local bucket = (R(pixel) // 16) * 256 + (G(pixel) // 16) * 16 + (B(pixel) // 16)
      local entry = counts[bucket] or { n = 0, r = 0, g = 0, b = 0 }
      entry.n, entry.r, entry.g, entry.b = entry.n + 1, entry.r + R(pixel), entry.g + G(pixel), entry.b + B(pixel)
      counts[bucket] = entry
      if entry.n > bestCount then best, bestCount = entry, entry.n end
    end
  end
  if not best then return nil, 0 end
  return { best.r / best.n, best.g / best.n, best.b / best.n }, bestCount
end
local keys = {}
local first = dominant(nil)
keys[1] = first
local second, secondCount = dominant(first)
if second and secondCount >= #border * 0.15 then keys[2] = second end
local function isKey(pixel)
  for _, key in ipairs(keys) do
    if near(pixel, key) then return true end
  end
  return false
end
local covered = 0
for _, pixel in ipairs(border) do
  if isKey(pixel) then covered = covered + 1 end
end
assert(covered >= #border * 0.9, string.format(
  "the border is not a flat background (%.0f%% matches); not keyed", covered * 100 / #border))

-- Flood fill from the border through background-coloured pixels.
local seen, queue, head, keyed = {}, {}, 1, 0
local function push(x, y)
  local index = y * width + x
  if not seen[index] and isKey(image:getPixel(x, y)) then
    seen[index] = true
    queue[#queue + 1] = index
  end
end
for x = 0, width - 1 do push(x, 0); push(x, height - 1) end
for y = 0, height - 1 do push(0, y); push(width - 1, y) end
while head <= #queue do
  local index = queue[head]
  head = head + 1
  local x, y = index % width, index // width
  image:drawPixel(x, y, color.rgba(0, 0, 0, 0))
  keyed = keyed + 1
  if x > 0 then push(x - 1, y) end
  if x < width - 1 then push(x + 1, y) end
  if y > 0 then push(x, y - 1) end
  if y < height - 1 then push(x, y + 1) end
end
local share = keyed / (width * height)
assert(share >= 0.05 and share <= 0.95, string.format("keyed %.1f%% of the image; not a subject on a background", share * 100))

local result = Sprite(sprite.spec)
result.layers[1]:cel(1).image:drawImage(image)
assert(result:saveCopyAs(output), "could not write keyed PNG")
local hex = {}
for _, key in ipairs(keys) do
  hex[#hex + 1] = string.format("#%02x%02x%02x", math.floor(key[1] + 0.5), math.floor(key[2] + 0.5), math.floor(key[3] + 0.5))
end
print("Keyed background: colors=" .. table.concat(hex, ",") .. " pixels=" .. keyed .. " of=" .. (width * height))
