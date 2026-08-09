// punto de entrada de la app

// importación moderna pero que por defecto no se puede ejecutar sino que hay que añadirle al packages.json 
// el "type": "module", en el archivo a importar hat qeu poner un export explicito a aquello qeu 
// quieres importar (no con el module.exports...) 
// import { emailTemplate } from "./js-fundations/01-template.js";


// const templateExports = require( './js-fundations/01-template.js' )
// const { emailTemplate } = require( './js-fundations/01-template.js' ) // importación tradicional de módulos de node


// console.log( emailTemplate );
// console.log( templateExports.emailTemplate );
// console.log( emailTemplate );

// require( './js-fundations/02-destructuring.js' )
// const { getUserByID } = require( './js-fundations/03-callbacks.js' )

// const users = [
//   { id: 1, name: "John Doe" },
//   { id: 2, name: "Jane Doe" }
// ]
// const findID = 2
// getUserByID( users, findID, ( err, user ) => {
//   if ( err ) {
//     // si le pasas un error custom aquí, aparece este pero si quieres el error qeu creastre para la función, 
//     // necesitas llamar al propio error
//     // throw new Error( `User not found with id ${ findID }` ) 
//     throw new Error( err )
//   }

//   // console.log( user );

//   // el problema de los callbacks es que incurren en el callback hell, que básicamente es la dificultad de 
//   // leer el código por culpa de la anidación y es mejor práctica usar las Promises
// } )


// ejer 05
// const { getUUID } = require( "./plugins/get-uuid.plugin.js" )
// const { getAge } = require( "./js-fundations/05.01-get-age.js" )

// const { buildMakePerson } = require( './js-fundations/05-factory.js' )

// const makePerson = buildMakePerson( { getAge, getUUID } )
// const obj = { name: 'John', birthdate: '1997-06-28' }

// const john = makePerson( obj )
// console.log( john );


// ejer 06
// const { getPokemonByIDForm1, getPokemonByIDForm2, getPokemonByIDForm3, getPokemonByIDForm4 } = require( './js-fundations/06-promises' )

/**
 * ¿POR QUÉ LAS RESPONSES LLEGAN EN ORDEN ALEATORIO?
 *
 * Ejecutando esto varias veces sale 1-3-2, luego 2-1-3, luego 1-2-3... Nunca es fijo.
 * Hay dos factores en juego, y operan en escalas de tiempo MUY distintas:
 *
 * 1) CÓDIGO SÍNCRONO vs ASÍNCRONO  → diferencia garantizada
 *    Node ejecuta este archivo entero de arriba abajo sin pausas. Llamar a las 3
 *    funciones solo LANZA los fetch y devuelve promesas en estado <pending>.
 *    Cualquier console.log suelto (fuera de un .then) se imprime ANTES que las 3
 *    responses, siempre. Ver el ejemplo comentado al final.
 *
 * 2) EL EVENT LOOP  → diferencia de microsegundos
 *    Los callbacks de .then van a la cola de MICROTASKS, que se vacía entera entre
 *    fase y fase del event loop. La forma 1 anida el .then dentro del .then:
 *
 *      fetch(url).then( r => { r.json().then(...) } )   ← anidada, forma 1
 *      fetch(url).then( r => r.json() ).then(...)       ← plana, formas 2 y 3
 *
 *    En la anidada, r.json() no se llama hasta que el .then externo ya corrió, así
 *    que empieza a leer el body un tick más tarde. En teoría la forma 1 va última.
 *
 * ¿Y POR QUÉ ENTONCES NO SE CUMPLE?
 *    Porque (2) mide microsegundos y la red mide milisegundos: ~1000x más. Son 3
 *    peticiones HTTP independientes, cada una con su conexión, su latencia y su
 *    jitter. La variabilidad de la red se come por completo la diferencia de ticks.
 *
 *    Regla mental: el event loop decide el orden entre tareas YA LISTAS. No decide
 *    cuándo llega una respuesta de red — eso lo decide el mundo exterior.
 *
 *    Para verlo determinista hay que quitar la red. Sustituyendo fetch(url) por algo
 *    resuelto al instante, el orden pasa a ser SIEMPRE 2, 3, 1 (manda solo el punto 2):
 *
 *      const fake = () => Promise.resolve( { json: () => Promise.resolve( { name: 'mew' } ) } )
 */

// forma 1: callback + .then anidado (callback hell en miniatura)
// getPokemonByIDForm1( 151, ( pokemon ) => {
//   console.log( "response1:", { pokemon } );
// } )

// forma 2: callback + cadena de .then plana
// getPokemonByIDForm2( 151, ( pokemon ) => {
//   console.log( "response2:", { pokemon } );
// } )

// forma 3: devuelve la promesa, sin callbacks. La más limpia.
// getPokemonByIDForm3( 151 )
//   .then( ( pokemon ) => console.log( "response3:", { pokemon } ) )
// // .catch( ( err ) => console.log( 'Error:', err.message ) ) // forma de manejar el error más "bonita"

// // Descomentar para comprobar el punto (1): esto imprime SIEMPRE primero, y siempre
// // con la promesa en <pending>, porque es código síncrono y no espera a nadie.
// // const pkm = getPokemonByIDForm3( 151 ).then( ( pokemon ) => pokemon )
// // console.log( "response3:", { pkm } ); // → response3: { pkm: Promise { <pending> } }

// console.log( "async/await:", getPokemonByIDForm4( 151 ) )


// ejer 07
// const { getPokemonByIDAsyncAwaitForm } = require( './js-fundations/07-async-await.js' )

// getPokemonByIDAsyncAwaitForm( 151 )
//   .then( ( pokemon ) => console.log( "async/await:", { pokemon } )
//   )
// const { axios } = require( './js-fundations/07.01-with-axios.js' )

// axios( 151 )
//   .then( ( pokemon ) => { console.log( "axios:", { pokemon } ) }
//   )


// ejercicio para loggers
// se importa son {} pq es lo único que hay, no es la importación de un obj
const buildLogger = require( "./plugins/logger.plugin.js" )
const logger = buildLogger( 'app.js' )
// este logger me crea 2 archivos que están predefinidos en el logger.plugin.js que son el 
// combined.log y el error.log. y cada vez que se ejecuta el archivo dicho (app.js) se guarda un log

logger.log( 'Hola mundo' )
logger.error( 'Esto es un error' )