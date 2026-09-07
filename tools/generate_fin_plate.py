import math
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

W, H = 1600, 900

# 1. Base dark void
canvas = np.zeros((H, W, 3), dtype=np.float32)

# Coordinates
Y, X = np.ogrid[:H, :W]

# 2. Dramatic cinematic lighting:
# Spotlight from top center
spot_dist = np.abs(X - 800) / (Y * 0.40 + 220.0)
spotlight = np.exp(-spot_dist**2.0) * (1.0 - (Y / H) * 0.6)

# Volumetric scarlet furnace fog and cyan cyber nebula
fog = (np.sin(X * 0.006 + Y * 0.004) * np.cos(X * 0.005 - Y * 0.006) + 1.0) * 0.5
nebula_crimson = np.exp(-((Y - 450) / 420.0)**2 - ((X - 350) / 550.0)**2) * 0.65 + fog * 0.12
nebula_cyan = np.exp(-((Y - 480) / 400.0)**2 - ((X - 1250) / 550.0)**2) * 0.55 + fog * 0.10

# Color layers (RGB)
canvas[:, :, 0] += spotlight * 50 + nebula_crimson * 210 + 12
canvas[:, :, 1] += spotlight * 45 + nebula_cyan * 85 + 8
canvas[:, :, 2] += spotlight * 65 + nebula_cyan * 190 + 16

# 3. Perspective Cyber Grid at floor level (Y > 580)
grid_mask = np.zeros((H, W), dtype=np.float32)
horizon_y = 580
for angle in np.linspace(-76, 76, 39):
    rad = math.radians(angle)
    x_end = 800 + math.tan(rad) * (H - horizon_y) * 1.8
    cv2.line(grid_mask, (800, horizon_y), (int(x_end), H), 1.0, 1, cv2.LINE_AA)

for i in range(1, 15):
    norm = (i / 14.0) ** 2.3
    y_line = int(horizon_y + norm * (H - horizon_y))
    intensity = 0.2 + 0.8 * norm
    cv2.line(grid_mask, (0, y_line), (W, y_line), intensity, 1, cv2.LINE_AA)

canvas[:, :, 0] += grid_mask * 18
canvas[:, :, 1] += grid_mask * 55
canvas[:, :, 2] += grid_mask * 90

# 4. Render Monumental Stretched Typography: "NIKHIL SIMHA"
font_path = "/System/Library/Fonts/Supplemental/Impact.ttf"
font1 = ImageFont.truetype(font_path, 250)
font2 = ImageFont.truetype(font_path, 280)

t1_img = Image.new("L", (1500, 300), 0)
d1 = ImageDraw.Draw(t1_img)
bb1 = d1.textbbox((0, 0), "NIKHIL", font=font1)
w1 = bb1[2] - bb1[0]
d1.text(((1500 - w1) // 2, 10), "NIKHIL", font=font1, fill=255)
t1_stretched = t1_img.crop(((1500 - w1)//2, bb1[1], (1500 + w1)//2, bb1[3])).resize((1360, 380), Image.Resampling.BICUBIC)

t2_img = Image.new("L", (1500, 300), 0)
d2 = ImageDraw.Draw(t2_img)
bb2 = d2.textbbox((0, 0), "SIMHA", font=font2)
w2 = bb2[2] - bb2[0]
d2.text(((1500 - w2) // 2, 10), "SIMHA", font=font2, fill=255)
t2_stretched = t2_img.crop(((1500 - w2)//2, bb2[1], (1500 + w2)//2, bb2[3])).resize((1360, 380), Image.Resampling.BICUBIC)

text_mask_full = np.zeros((H, W), dtype=np.float32)
x_off = (W - 1360) // 2
text_mask_full[50:430, x_off:x_off+1360] = np.array(t1_stretched).astype(np.float32) / 255.0
text_mask_full[460:840, x_off:x_off+1360] = np.array(t2_stretched).astype(np.float32) / 255.0

# 5. Authentic metallic cyber weathering & fine scanline incisions
grunge_base = cv2.resize(np.random.uniform(0.88, 1.0, (120, 160)).astype(np.float32), (W, H))
grunge_base = cv2.GaussianBlur(grunge_base, (5, 5), 0)
scanlines = (np.sin(Y * 1.2) * 0.05 + 0.95).astype(np.float32)

letter_core = text_mask_full * grunge_base * scanlines

# Neon edge rims / chromatic halo around text
kernel_edge = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
dilated = cv2.dilate(text_mask_full, kernel_edge)
edge_rim = np.clip(dilated - text_mask_full, 0.0, 1.0)

# Soft glow around letters
glow_kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (35, 35))
soft_glow = cv2.dilate(text_mask_full, glow_kernel)
soft_glow = cv2.GaussianBlur(soft_glow, (45, 45), 0)

# 6. Composite into final image
letter_color = np.zeros((H, W, 3), dtype=np.float32)
letter_color[:, :, 0] = letter_core * 248
letter_color[:, :, 1] = letter_core * 238
letter_color[:, :, 2] = letter_core * 232

horiz_ratio = np.linspace(0.0, 1.0, W)[None, :]
rim_r = edge_rim * (255 * (1.0 - horiz_ratio) + 20 * horiz_ratio)
rim_g = edge_rim * (30 * (1.0 - horiz_ratio) + 225 * horiz_ratio)
rim_b = edge_rim * (70 * (1.0 - horiz_ratio) + 255 * horiz_ratio)

outer_r = soft_glow * (180 * (1.0 - horiz_ratio) + 8 * horiz_ratio) * 0.40
outer_g = soft_glow * (15 * (1.0 - horiz_ratio) + 130 * horiz_ratio) * 0.40
outer_b = soft_glow * (40 * (1.0 - horiz_ratio) + 210 * horiz_ratio) * 0.40

alpha = text_mask_full[:, :, None]
composite = canvas * (1.0 - alpha) + letter_color * alpha
composite[:, :, 0] += rim_r + outer_r
composite[:, :, 1] += rim_g + outer_g
composite[:, :, 2] += rim_b + outer_b

grain = np.random.normal(0, 2.5, (H, W, 3)).astype(np.float32)
final = np.clip(np.nan_to_num(composite + grain), 0, 255).astype(np.uint8)

bgr = cv2.cvtColor(final, cv2.COLOR_RGB2BGR)
cv2.imwrite("public/fin/plate.jpg", bgr, [cv2.IMWRITE_JPEG_QUALITY, 95])
cv2.imwrite("/Users/nikhilsimha/.gemini/antigravity-ide/brain/0c7760e7-128e-4b31-80f3-1bbae14c1590/new_plate_v3.jpg", bgr)
print("Saved final public/fin/plate.jpg without warnings!")
