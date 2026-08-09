// const { httpClientPlugin } = require( "../plugins/http-client.plugin.js" ); // sin alias
const { httpClientPlugin: http } = require( "../plugins/http-client.plugin.js" ); // con alias

const getPokemonByIDAsyncAwaitForm = async ( id ) => {

  const url = `https://pokeapi.co/api/v2/pokemon/${ id }`

  // uso del patron adaptador
  const pokemon = await http.get( url )

  return pokemon.name
}

module.exports = {
  getPokemonByIDAsyncAwaitForm
}

/**
 * Patrones adaptadores de FetchAPI
 */