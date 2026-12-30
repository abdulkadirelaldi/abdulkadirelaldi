// Çılgın'ın balonda söyledikleri. İsim ya da özel söz eklemek için burası yeterli.
export const LINES = {
  selam: ['Pembe kurbağa yok mu demiştin? Merhaba, ben Çılgın!'],
  dokun: ['Kafama vurma, zaten çılgınım!', 'Hop! Orada beyin var, sanırım.', 'Bir daha yap bakayım. Yok, yapma!'],
  sersem: ['Kaç tanesin sen? Hepiniz de çok güzelsiniz.'],
  gidikla: ['Hihihi, göbeğim olmaz!', 'Dur, gıdıklanıyorum!', 'Vırrahaha!'],
  zipla: ['Hoppaa!', 'Ayağım! Neyse, üç parmağım daha var.', 'Bugün bacak günü!'],
  goz: ['Gözüm! O bana lazımdı.', 'Göz kırptım sayalım.'],
  kol: ['Çak bir beşlik! Gerçi üç parmağım var.', 'Elimi mi tutuyorsun? Vay.'],
  sev: ['Mmm, tam orası.', 'Pembeliğim arttı galiba.', 'Devam et, kimseye söylemem.'],
  op: ['Prens olmadım ama daha pembe oldum!', 'Bir daha öp, belki bu sefer tutar.', 'Eridim, bittim, gölet oldum.'],
  tac: ['Üç öpücük yetti: karşında Prens Çılgın!'],
  sinek: ['Sinek! Üstüne dokun, dilimi izle!'],
  yut: ['Çıtır çıtır!', 'Biraz tuz olsa tam olacak.', 'Bir tane daha var mı?'],
  gegir: ['Pardon! Beş sinek biraz fazla geldi.'],
  dans: ['Kay kenara, sahne benim!'],
  virakla: ['Vırak! Bu, seni gördüğüme sevindim demek.'],
  dinle: ['Kulağım sende, bir şey söyle!'],
  mikrofonYok: ['Seni duyamıyorum. Mikrofona izin ver ya da beni Safari veya Chrome’da aç.'],
};
export function pick(list, last) { const pool = list.length > 1 ? list.filter((l) => l !== last) : list; return pool[Math.floor(Math.random() * pool.length)]; }
