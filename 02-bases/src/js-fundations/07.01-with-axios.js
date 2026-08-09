const { withAxios } = require( "../plugins/http-client.axios.plugin.js" )

const getPokemonByIDWithAxios = async ( id ) => {

  const url = `https://pokeapi.co/api/v2/pokemon/${ id }`

  // uso del patron adaptador
  const pokemon = await withAxios.get( url )

  return pokemon.name
}

module.exports = {
  axios: getPokemonByIDWithAxios
}

/**
 * Patrones adaptadores de FetchAPI
 */