
/**
 * Patrones adaptadores de FetchAPI con Axios
 */

const axios = require( 'axios' ); // porque uso CommonJS y no modules

const httpWithAxios = {
  get: async ( url ) => {
    try {
      const response = await axios.get( url );
      // const {data} = await axios.get( url ); // con axios me devuelve directamente la data, no hace falta hacer un .json()

      return response.data

    } catch ( error ) {
      console.error( error );
    }
  },
  post: async ( url, body ) => {
    // throw new Error( 'Not implemented' ); // commented for testing
    throw ( 'Not implemented' );
  },
  put: async ( url, body ) => {
    // throw new Error( 'Not implemented' ); // commented for testing
    throw ( 'Not implemented' );
  },
  delete: async ( url ) => {
    // throw new Error( 'Not implemented' ); // commented for testing
    throw ( 'Not implemented' );
  },
}

module.exports = {
  withAxios: httpWithAxios
}