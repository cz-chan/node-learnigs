
/**
 * Patrones adaptadores de FetchAPI
 * 
 * si tenemos dependencias de terceros siempre vamos a tener que adaptarlo para nuestro código por si el 
 * día de mañana cambia, poder cambiarlo sencillamente desde un único lugar
 */

const httpClientPlugin = {
  // objeto que tiene como key un get y como value una función que recibe una url
  get: async ( url ) => {
    const response = await fetch( url )
    const data = await response.json()
    return data;
  }
}

module.exports = {
  httpClientPlugin
}