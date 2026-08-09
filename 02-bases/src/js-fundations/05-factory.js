// un factory function es una función que crea a otra función

// import { v4 as uuidv4 } from 'uuid';
// const { getUUID } = require( '../plugins/get-uuid.plugin.js' )
// const { getAge } = require( './05.01-get-age.js' )

/**
 * es buena práctica no usar paquetes en las propias funciones pq si el algún punto teines que sustituirlo, 
 * tendrás que ir función por función intentando eliminar cada uno de los elementos.
 * 
 * Tenemos que crear nuestro propio patrón adaptador con tal de crear una mejor arquitectura y tener buenos
 * patrones de diseño (esto se llama patrón adaptador) por eso elimino la dependencia de uuid de aquí y me 
 * la llevo al public/get-uuid.adapter.js
 */

// const obj = { name: 'John', birthdate: '1997-06-28' }

/**
 * para no tener que hacer importaciones en este archivo y crear este patron de factory function
 * se centra en la creación de funciones que actúan como fábricas para crear objetos
 * 
 * Esto a su vez nos libra de tener que estar enviando dependencias constantemente a este archivo. Para
 * ello me creo una función makeBuildPerson que sería retornar la propia función buildPerson pero la creación
 * de la misma de manera aislada.
 * 
 * Por lo que esta función recibe las 2 funciones como argumento y puedo quitar de este archivo las 
 * dependencia que me hacían falta en un momento para crearla
 * 
const { getUUID } = require( '../plugins/get-uuid.plugin.js' )
const { getAge } = require( './05.01-get-age.js' )
 */

const buildMakePerson = ( { getAge, getUUID } ) => {
  return ( { name, birthdate } ) => {

    /**
     * en JS se podría trabajar con clases pero es más rápido la ejecución con factory funct. Este patron 
     * 
     */

    return {
      id: getUUID(),
      name: name,
      birthdate: birthdate,
      // la factory soluciona por ejemeplo este problema del age ya que necesito algo que me pueda calcular el año de nacimiento de manera real
      age: getAge( birthdate )
    }
  }
}

// const buildPerson = ( { name, birthdate } ) => {

//   /**
//    * en JS se podría trabajar con clases pero es más rápido la ejecución con factory funct. Este patron 
//    * 
//    */

//   return {
//     id: getUUID(),
//     name: name,
//     birthdate: birthdate,
//     // la factory soluciona por ejemeplo este problema del age ya que necesito algo que me pueda calcular el año de nacimiento de manera real
//     age: getAge( birthdate )
//   }

// }

// const john = buildPerson( obj )
// console.log( john );

module.exports = {
  // buildPerson,
  buildMakePerson,
}