// Kamera ve oda görüntülerinin kapsadığı açılar. Oyun da çizim aracı da burayı kullanır; değişirse odalar yeniden çizilmelidir.
export const CAMERA = {
  gunduz: { at: [0, 1.75, 6.4], to: [0, 1.17, 0] },
  gece: { at: [0, 2.75, 3.3], to: [0, 1.02, -0.75] },
};
/** Görüntünün yarı açılarının tanjantı ve piksel boyu. */
export const PLATE = {
  dikey: { h: 0.2, v: 0.42, w: 1200, t: 2520 },
  yatay: { h: 0.58, v: 0.262, w: 2090, t: 944 },
};
/** Ekran oranına göre görüntü ve kameranın görüş açısı. */
export function frame(aspect) {
  if (aspect < 1) { const v = Math.min(PLATE.dikey.v, 0.187 / aspect); return { plate: 'dikey', v, h: v * aspect }; }
  const h = Math.min(PLATE.yatay.h, 0.258 * aspect); return { plate: 'yatay', h, v: h / aspect };
}
