# Бабуля с одной клюкой

Создана встроенным ImageGen 26 ноября 2026 по среднему персонажу атласа
`assets/characters.png`. Результат: `assets/babulya-cane.png`, 1536×1024, RGBA.
Область фигуры для Canvas: x=34, y=40, ширина=1452, высота=935.
Одна горизонтальная клюка уже является частью спрайта; отдельная клюка кодом
не рисуется. Пустая вторая рука сжата в кулак. Якорь тела смещён вправо внутри
изображения, чтобы длинная клюка не сдвигала тело относительно игровой координаты.

## Исходный промпт

Use case: identity-preserve / stylized-concept. Asset type: a SINGLE standalone transparent 2D game sprite. Input image is visual reference for identity and style: use ONLY the middle character, the stout elderly grandmother. Create this SAME grandmother running and attacking with ONE AND ONLY ONE wooden hooked walking cane. She faces LEFT in a side-view / slight three-quarter pose. Keep recognizable face, hooked long nose, thick grey eyebrows, burgundy headscarf, purple long dress, brown shoes, stout body and matching crisp dark outlines, flat cel colors and simple shading. Both feet visible, energetic running stride. She holds her ONLY cane HORIZONTALLY at shoulder / lower-face height (roughly upper quarter of the full body), pointing far FORWARD TO THE LEFT so the player must lie down under it. Her arm is lifted naturally to grip the horizontal shaft near her shoulder; the hooked crook is at its LEFT leading end. The long continuous single cane extends from that left tip to the single gripping hand, no separate pieces. Other hand is EMPTY, clenched in a fist. No vertical cane, no spare cane, no second stick, no extra weapons, no added hands, no duplicate limbs. The entire body, headscarf, cane and hook fully visible with small transparent margins. Wide landscape framing around full figure and horizontal cane, approximately 3:2. Genuine transparent alpha background. No ground, no shadows outside figure, no scenery, no other characters, no text, no watermark. Preserve the exact reference cartoon style and clothing palette.

## Уточнение прозрачного фона

Use case: background-extraction. Edit this sprite, preserving the grandmother and her ONE horizontal hooked wooden cane exactly, including the pose, anatomy, face, costume, colors, outlines, and framing. Remove ALL colored haze, glow, aura, bloom, ambient shadow, vignette, and background pixels around her and the cane. Outside the solid cartoon silhouette of the character and cane, the image must be completely transparent (alpha 0), with only normal 1-pixel antialiasing at the outlines. The character must be a crisp clean isolated game sprite on genuinely transparent background, not a sprite with translucent colored clouds. Do not change the grandmother or add anything.
