const getPokemonByIDForm1 = ( id, callback ) => {

  const url = `https://pokeapi.co/api/v2/pokemon/${ id }`

  // el problema de esta forma es que se forma el callback hell
  fetch( url )
    .then( ( response ) => {
      response.json()
        .then( ( pokemon ) => {
          callback( pokemon.name )
        } )
    } )

}

const getPokemonByIDForm2 = ( id, callback ) => {

  const url = `https://pokeapi.co/api/v2/pokemon/${ id }`

  // el problema de esta forma es que se forma el callback hell
  fetch( url )
    .then( ( response ) =>
      response.json()
      // como esto es una promesa, se puede hacer otro .then
    )
    .then( ( pokemon ) =>
      callback( pokemon.name )
    )

}

/**
 * la forma 3 es la más bonita, moderna y viable ya que dejas de trabajar con los callbacks
 */

const getPokemonByIDForm3 = ( id ) => {

  const url = `https://pokeapi.co/api/v2/pokemon/${ id }`

  // hacemos el return del fetch por lo que la función pasa a devolver una promise
  return fetch( url )
    .then( ( resp ) => resp.json() )
    .then( ( pokemon ) => pokemon.name )
  // .then( () => { throw new Error( 'Pokemon no encontrado' ) } )

}

// forma moderna: async/await
const getPokemonByIDForm4 = async ( id ) => {

  // const url = `https://pokeapi.co/api/v2/pokemon/${ id }`


  // const resp = await fetch( url ) // código bloqueante
  // const pokemon = await resp.json()
  // // const name = await pokemon.name

  // // si quiero lanzar un error aquí sería:

  // // y lo recojo en el app.js o donde esté llamándolo con el trycatch

  // // console.log( pokemon.name )
  // return pokemon.name

  /**
   * el siguiente código lo estoy creando para poder pasar los errores en lso tests.
   */
  try {
    const url = `https://pokeapi.co/api/v2/pokemon/${ id }`


    const resp = await fetch( url ) // código bloqueante
    const pokemon = await resp.json()
    return pokemon.name;
  } catch ( error ) {
    throw new Error( `Pokemon with id ${ id } does not exist.` )
    // throw ( `Pokemon with id ${ id } does not exist.` )
  }
}

module.exports = {
  getPokemonByIDForm1,
  getPokemonByIDForm2,
  getPokemonByIDForm3,
  getPokemonByIDForm4,
}