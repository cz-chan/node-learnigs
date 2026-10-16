/*
  formato de un path de contenido, ya decodificado y en NFC.
  segmentos de minúsculas, números, "-" y "ñ", separados por una sola "/".

  ^                  empieza aquí (nada antes: sin "/" inicial)
  [a-z0-9ñ-]+        primer segmento: uno o más de esos caracteres
  (?:\/[a-z0-9ñ-]+)*  "/" + otro segmento, cero o más veces
                      (?: … ) agrupa sin capturar; \/ es la barra escapada
  $                  termina aquí (nada después: sin "/" final)

  ✅ biblioteca/the-mom-test · behavior/diseño/ley-de-hick
  ❌ /biblioteca/x (barra inicial) · biblioteca/x/ (barra final) · biblioteca//x
  ❌ Biblioteca/X (mayúsculas) · biblioteca/<script> · biblioteca/../x

  ojo: la "ñ" del regex está en NFC (un solo carácter). por eso se valida
  después de normalizar: una "n" + tilde combinable no encajaría.
*/
export const REGEX = { contentPath: /^[a-z0-9ñ-]+(?:\/[a-z0-9ñ-]+)*$/ };
