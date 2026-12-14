-- Reference picture for a game sprite brief: left, the current in-game Yui (the style sample,
-- Human 2026-12-14); right, the front and right-side views of the person's canonical sheet 01.
-- aseprite -b --script-param yui=<player-yui.png> --script-param x=1260 --script-param y=0
--   --script-param sheet=<sheet 01> --script-param a=<x,y,w,h front> --script-param b=<x,y,w,h right side>
--   --script-param out=docs/agent-work/refs/yorunoshirube-char-<person>-game-reference.png --script <this file>
local W,H=1280,900
local o=Sprite(W,H,ColorMode.RGB); local img=Image(W,H,ColorMode.RGB)
img:clear(app.pixelColor.rgba(128,128,128,255))
local function crop(path,x,y,w,h,scale,rs)
  local s=app.open(path); local t=Image(s.width,s.height,ColorMode.RGB); t:drawSprite(s,1)
  local c=Image(t,Rectangle(x,y,w,h)); c:resize{width=math.floor(w*scale),height=math.floor(h*scale),method=rs}; s:close(); return c end
local p=app.params
img:drawImage(crop(p.yui,tonumber(p.x),tonumber(p.y),180,180,3.5,"nearest"),Point(0,135))
for i,r in ipairs{p.a,p.b} do local x,y,w,h=r:match("(%d+),(%d+),(%d+),(%d+)"); local c=crop(p.sheet,tonumber(x),tonumber(y),tonumber(w),tonumber(h),850/tonumber(h),"bilinear"); img:drawImage(c,Point(i==1 and 640 or 975,25)) end
o.cels[1].image=img
o:saveCopyAs(p.out)
