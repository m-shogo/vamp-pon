-- Reference picture for a game sprite brief: left, the current in-game Yui (the style sample,
-- Human 2026-12-14); right, the front and right-side views of the person's canonical sheet 01.
-- aseprite -b --script-param yui=<player-yui.png> --script-param x=1260 --script-param y=0
--   --script-param sheet=<sheet 01> --script-param a=<x,y,w,h front> --script-param b=<x,y,w,h right side>
--   [--script-param c=<x,y,w,h held item>]
--   --script-param out=docs/agent-work/refs/yorunoshirube-char-<person>-game-reference.png --script <this file>
local W,H=1280,900
local o=Sprite(W,H,ColorMode.RGB); local img=Image(W,H,ColorMode.RGB)
img:clear(app.pixelColor.rgba(128,128,128,255))
local function crop(path,x,y,w,h,scale,rs)
  local s=app.open(path); local t=Image(s.width,s.height,ColorMode.RGB); t:drawSprite(s,1)
  local c=Image(t,Rectangle(x,y,w,h)); c:resize{width=math.floor(w*scale),height=math.floor(h*scale),method=rs}; s:close(); return c end
local p=app.params
img:drawImage(crop(p.yui,tonumber(p.x),tonumber(p.y),180,180,3.5,"nearest"),Point(0,135))
-- Both body views share one height (at most 850) that leaves room for the held item.
local function rect(r) local x,y,w,h=(r or ""):match("(%d+),(%d+),(%d+),(%d+)"); if x then return {tonumber(x),tonumber(y),tonumber(w),tonumber(h)} end end
local a,b,c=rect(p.a),rect(p.b),rect(p.c)
local itemScale=c and math.min(0.65,130/c[3]) or 0
local room=W-590-20-20-(c and math.floor(c[3]*itemScale)+10 or 0)
local height=math.min(850,math.floor(room/(a[3]/a[4]+b[3]/b[4])))
local X=590
for _,r in ipairs{a,b,c} do
  local part=crop(p.sheet,r[1],r[2],r[3],r[4],r==c and itemScale or height/r[4],"bilinear")
  img:drawImage(part,Point(X,H-25-part.height)); X=X+part.width+20
end
o.cels[1].image=img
o:saveCopyAs(p.out)
