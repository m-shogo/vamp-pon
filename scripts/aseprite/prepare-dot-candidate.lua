-- Prepare a review copy of a single transparent PNG for the requested cell.
local input = assert(app.params.input, "input PNG is required")
local output = assert(app.params.output, "output base path is required")
local width = tonumber(app.params.width)
local height = tonumber(app.params.height)
local minAlpha = tonumber(app.params["min-alpha"] or "1")
assert(minAlpha and minAlpha >= 1 and minAlpha <= 255 and minAlpha % 1 == 0, "invalid alpha threshold")
assert(width and width >= 3 and width % 1 == 0, "invalid cell width")
assert(height and height >= 3 and height % 1 == 0, "invalid cell height")
assert(input:lower():match("%.png$"), "input must be PNG")

local pngPath = output .. ".png"
local sourcePath = output .. ".aseprite"
assert(not app.fs.isFile(pngPath) and not app.fs.isFile(sourcePath),
  "choose an unused output base path")

local original = assert(app.open(input), "cannot read candidate PNG")
assert(#original.frames == 1 and original.colorMode == ColorMode.RGB,
  "expected a single RGB/RGBA frame")

local scale = math.min((width - 2) / original.width, (height - 2) / original.height, 1)
local fittedWidth = math.max(1, math.floor(original.width * scale + 0.5))
local fittedHeight = math.max(1, math.floor(original.height * scale + 0.5))
local source = Image(original.spec)
source:drawSprite(original, 1)
local rgbaA = app.pixelColor.rgbaA
local hasTransparent = false
local hasVisible = false
for pixel in source:pixels() do
  local alpha = rgbaA(pixel())
  if alpha > 0 and alpha < minAlpha then
    pixel(0)
    alpha = 0
  end
  hasTransparent = hasTransparent or alpha == 0
  hasVisible = hasVisible or alpha > 0
end
assert(hasTransparent and hasVisible, "expected a visible candidate with transparent pixels")

if fittedWidth ~= original.width or fittedHeight ~= original.height then
  source:resize{width = fittedWidth, height = fittedHeight, method = "nearest"}
end

local review = Sprite(width, height, ColorMode.RGB)
local cel = review.layers[1]:cel(1)
local offset = Point(math.floor((width - fittedWidth) / 2), math.floor((height - fittedHeight) / 2))
cel.image:drawImage(source, offset)

local drawn = false
for pixel in cel.image:pixels() do
  if rgbaA(pixel()) > 0 then
    drawn = true
    assert(pixel.x > 0 and pixel.y > 0 and pixel.x < width - 1 and pixel.y < height - 1,
      "candidate pixels touch the cell edge")
  end
end
assert(drawn, "candidate vanished when resized")
assert(review:saveAs(sourcePath), "could not save review source")
assert(review:saveCopyAs(pngPath), "could not export review PNG")
